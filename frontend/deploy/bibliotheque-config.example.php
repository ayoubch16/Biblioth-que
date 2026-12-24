<?php
/**
 * Configuration du proxy de production (public/proxy.php).
 *
 * 1. Copier ce fichier sous le nom « bibliotheque-config.php » à côté de
 *    public_html (jamais dans public_html), même si le site est dans un sous-dossier :
 *        domains/devchoukri.com/bibliotheque-config.php
 *        domains/devchoukri.com/public_html/biblio/index.html …
 * 2. Remplacer les valeurs.
 * Ne jamais versionner le vrai fichier : il contient la clé Gemini.
 */
return [
    // Adresse du backend FastAPI déployé (sans / final).
    'backend_url' => 'https://biblio-e5d1f12b.fastapicloud.dev',

    // Clé gratuite créée sur https://aistudio.google.com (laisser vide pour désactiver l'IA).
    'gemini_api_key' => '',

    // Modèles autorisés (doit contenir iaModele de environment.prod.ts).
    'modeles_ia' => ['gemini-flash-lite-latest', 'gemini-flash-latest'],

    // Requêtes IA maximales par minute et par adresse IP, pour un adhérent connecté.
    'ia_requetes_par_minute' => 30,

    // Requêtes IA maximales par minute et par adresse IP, pour un visiteur non connecté
    // (assistant du site public). Plus basse : cette route est ouverte à tous.
    'ia_requetes_par_minute_visiteur' => 5,
];
