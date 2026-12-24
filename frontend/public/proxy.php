<?php
/**
 * Proxy du frontend Ex Libris en production (Hostinger), équivalent de proxy.conf.js :
 *
 *   /backend/...  → backend FastAPI (le backend n'autorise pas le CORS : le navigateur
 *                   passe donc par ce même domaine).
 *   /ia/...       → API Google Gemini. La clé reste sur le serveur. Un adhérent connecté
 *                   envoie son jeton (vérifié auprès du backend) et a une limite de requêtes
 *                   par adresse IP ; un visiteur sans jeton peut aussi utiliser l'assistant
 *                   du site public, avec une limite plus basse (ia_requetes_par_minute_visiteur).
 *
 * Configuration : fichier bibliotheque-config.php placé dans le premier dossier HORS de
 * public_html (ex. domains/devchoukri.com/), donc jamais téléchargeable.
 * Modèle : deploy/bibliotheque-config.example.php.
 * À défaut, variables d'environnement BACKEND_URL et GEMINI_API_KEY.
 */

declare(strict_types=1);

$config = chargerConfig();

$BACKEND = rtrim((string) ($config['backend_url'] ?? (getenv('BACKEND_URL') ?: 'https://biblio-e5d1f12b.fastapicloud.dev')), '/');
$CLE_GEMINI = (string) ($config['gemini_api_key'] ?? (getenv('GEMINI_API_KEY') ?: ''));
$MODELES_IA = $config['modeles_ia'] ?? ['gemini-flash-lite-latest', 'gemini-flash-latest'];
$IA_PAR_MINUTE = (int) ($config['ia_requetes_par_minute'] ?? 30);
$IA_PAR_MINUTE_VISITEUR = (int) ($config['ia_requetes_par_minute_visiteur'] ?? 5);

const GEMINI = 'https://generativelanguage.googleapis.com';
const CORPS_MAX = 512 * 1024;

// ------------------------------------------------------------------ Routage
$base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/');
$uri = (string) $_SERVER['REQUEST_URI'];
$chemin = substr($uri, strlen($base)); // ex. /backend/catalogue/livres?page=1

if (strpos($chemin, '/backend/') === 0) {
    $entetes = ['Content-Type: ' . ($_SERVER['CONTENT_TYPE'] ?? 'application/json')];
    $auth = enteteAuthorization();
    if ($auth !== '') {
        $entetes[] = 'Authorization: ' . $auth;
    }
    relayer($_SERVER['REQUEST_METHOD'], $BACKEND . substr($chemin, strlen('/backend')), $entetes, corps());
}

if (strpos($chemin, '/ia/') === 0) {
    $route = parse_url(substr($chemin, strlen('/ia')), PHP_URL_PATH);
    if ($_SERVER['REQUEST_METHOD'] !== 'POST'
        || !preg_match('#^/v1beta/models/([\w.-]+):generateContent$#', (string) $route, $m)
        || !in_array($m[1], $MODELES_IA, true)) {
        repondre(404, ['error' => ['message' => 'Requête IA non autorisée.']]);
    }
    if ($CLE_GEMINI === '') {
        repondre(403, ['error' => ['message' => 'API key absente sur le serveur (gemini_api_key).']]);
    }
    $jeton = (string) ($_SERVER['HTTP_X_BIB_SESSION'] ?? '');
    if ($jeton !== '' && !sessionValide($jeton, $BACKEND)) {
        // Jeton présent mais refusé : le frontend le renouvelle puis réessaie.
        repondre(401, ['error' => ['message' => 'Connexion requise pour utiliser l’IA.']]);
    }
    // Sans jeton : visiteur non connecté, avec une limite plus basse par adresse IP.
    $adherent = $jeton !== '';
    if (!sousLaLimite($adherent ? $IA_PAR_MINUTE : $IA_PAR_MINUTE_VISITEUR, $adherent ? 'adherent' : 'visiteur')) {
        repondre(429, ['error' => ['message' => 'Trop de requêtes IA, réessayez dans une minute.']]);
    }
    relayer('POST', GEMINI . $route, ['Content-Type: application/json', 'x-goog-api-key: ' . $CLE_GEMINI], corps());
}

repondre(404, ['detail' => 'Not Found']);

// ------------------------------------------------------------------ Fonctions

/**
 * Lit bibliotheque-config.php dans le premier dossier parent situé HORS de la racine
 * web (public_html), que le site soit à la racine du domaine ou dans un sous-dossier.
 */
function chargerConfig(): array
{
    $normaliser = function (string $chemin): string {
        return rtrim(str_replace('\\', '/', $chemin), '/');
    };
    $racineWeb = $normaliser((string) (realpath((string) ($_SERVER['DOCUMENT_ROOT'] ?? '')) ?: ''));
    $dossier = $normaliser(__DIR__);
    do {
        $dossier = $normaliser(dirname($dossier));
        $dansLeSite = $racineWeb !== '' && strpos($dossier . '/', $racineWeb . '/') === 0;
    } while ($dansLeSite && $dossier !== $normaliser(dirname($dossier)));

    $fichier = $dossier . '/bibliotheque-config.php';
    $config = is_file($fichier) ? require $fichier : [];
    return is_array($config) ? $config : [];
}

function corps(): string
{
    $corps = (string) file_get_contents('php://input', false, null, 0, CORPS_MAX + 1);
    if (strlen($corps) > CORPS_MAX) {
        repondre(413, ['detail' => 'Requête trop volumineuse.']);
    }
    return $corps;
}

function enteteAuthorization(): string
{
    return (string) ($_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
}

/** Envoie la requête à la cible et renvoie sa réponse (statut, type, corps) au navigateur. */
function relayer(string $methode, string $url, array $entetes, string $corps): void
{
    $typeReponse = 'application/json';
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST => $methode,
        CURLOPT_HTTPHEADER => $entetes,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 90,
        CURLOPT_HEADERFUNCTION => function ($ch, string $ligne) use (&$typeReponse): int {
            if (stripos($ligne, 'Content-Type:') === 0) {
                $typeReponse = trim(substr($ligne, 13));
            }
            return strlen($ligne);
        },
    ]);
    if ($methode !== 'GET' && $methode !== 'DELETE' && $corps !== '') {
        curl_setopt($ch, CURLOPT_POSTFIELDS, $corps);
    }
    $reponse = curl_exec($ch);
    $statut = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);

    if ($reponse === false || $statut === 0) {
        repondre(502, ['detail' => 'Service injoignable.']);
    }
    http_response_code($statut);
    header('Content-Type: ' . $typeReponse);
    header('Cache-Control: no-store');
    echo $reponse;
    exit;
}

function repondre(int $statut, array $json): void
{
    http_response_code($statut);
    header('Content-Type: application/json');
    header('Cache-Control: no-store');
    echo json_encode($json, JSON_UNESCAPED_UNICODE);
    exit;
}

/** Jeton d'accès du backend valide ? Vérifié auprès du backend, puis gardé 5 minutes en cache. */
function sessionValide(string $jeton, string $backend): bool
{
    if ($jeton === '' || strlen($jeton) > 4096) {
        return false;
    }
    $cache = sys_get_temp_dir() . '/bib-ia-session-' . hash('sha256', $jeton);
    if (is_file($cache) && time() - (int) filemtime($cache) < 300) {
        return true;
    }
    $ch = curl_init($backend . '/compte/moi');
    curl_setopt_array($ch, [
        CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $jeton],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 20,
    ]);
    curl_exec($ch);
    $ok = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE) === 200;
    curl_close($ch);
    if ($ok) {
        @touch($cache);
    }
    return $ok;
}

/**
 * Limite simple par adresse IP (fenêtre glissante d'une minute). Chaque portée
 * (« adherent », « visiteur ») a son propre compteur.
 */
function sousLaLimite(int $parMinute, string $portee): bool
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? 'inconnue');
    $fichier = sys_get_temp_dir() . '/bib-ia-limite-' . hash('sha256', $portee . '|' . $ip);
    $f = @fopen($fichier, 'c+');
    if ($f === false) {
        return true; // pas de stockage temporaire : on ne bloque pas
    }
    flock($f, LOCK_EX);
    $maintenant = time();
    $horodatages = array_filter(
        (array) json_decode((string) stream_get_contents($f), true),
        function ($t) use ($maintenant): bool {
            return is_int($t) && $maintenant - $t < 60;
        }
    );
    $autorise = count($horodatages) < $parMinute;
    if ($autorise) {
        $horodatages[] = $maintenant;
    }
    ftruncate($f, 0);
    rewind($f);
    fwrite($f, json_encode(array_values($horodatages)));
    flock($f, LOCK_UN);
    fclose($f);
    return $autorise;
}
