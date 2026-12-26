/**
 * Génère src/assets/mock/db.json : jeu de données de démonstration cohérent.
 *
 * Usage :
 *   npm run mock:generate                 → dates calculées par rapport à aujourd'hui
 *   npm run mock:generate -- 2026-12-09   → par rapport à une date donnée
 *
 * Les dates (emprunts, retards, commandes…) sont exprimées en décalage de jours
 * par rapport à la date de référence : relancer le script « rajeunit » les
 * données (les emprunts en retard restent en retard).
 * Le script vérifie toutes les clés étrangères et les règles de gestion avant
 * d'écrire le fichier, et s'arrête en cas d'incohérence.
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT = resolve(ROOT, 'src/assets/mock/db.json');

// Mêmes valeurs que src/app/core/config/app.constants.ts
const DUREE_EMPRUNT_JOURS = 28;
const AMENDE_PAR_JOUR = 5;
const MOT_DE_PASSE_DEMO = 'password123';

// --- Dates -------------------------------------------------------------------
const refArg = process.argv[2];
const REF = refArg ? new Date(`${refArg}T00:00:00Z`) : new Date();
REF.setUTCHours(0, 0, 0, 0);
if (Number.isNaN(REF.getTime())) throw new Error(`Date de référence invalide : ${refArg}`);

/** Date ISO (YYYY-MM-DD) décalée de `offset` jours par rapport à la référence. */
const jour = (offset) => {
  const d = new Date(REF);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
};
/** Date-heure ISO sans fuseau, comme FastAPI la sérialise pour un datetime naïf. */
const jourHeure = (offset, heure) => `${jour(offset)}T${heure}:00`;
const diffJours = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

// --- ISBN-13 valides (préfixe 978-2, francophonie) -----------------------------
const isbn13 = (id) => {
  const base = `9782${String(7_000_000 + ((id * 7_919_311) % 2_999_999)).padStart(8, '0')}`;
  const somme = [...base].reduce((s, c, i) => s + Number(c) * (i % 2 === 0 ? 1 : 3), 0);
  return base + ((10 - (somme % 10)) % 10);
};

// =============================================================================
//  RÉFÉRENTIELS
// =============================================================================
const categories = ['Roman', 'Science', 'Histoire', 'Informatique', 'Philosophie', 'Jeunesse'].map(
  (nom, i) => ({ id_categorie: i + 1, nom }),
);
const CAT = Object.fromEntries(categories.map((c) => [c.nom, c.id_categorie]));

const editeurs = [
  ['Gallimard', 'France'],
  ['Éditions du Seuil', 'France'],
  ['Albin Michel', 'France'],
  ['Flammarion', 'France'],
  ['Éditions Le Fennec', 'Maroc'],
  ['Pearson', 'Royaume-Uni'],
].map(([nom, pays], i) => ({ id_editeur: i + 1, nom, pays }));
const ED = { gallimard: 1, seuil: 2, albin: 3, flammarion: 4, fennec: 5, pearson: 6 };

// Noms arabes (brouillon, à relire) : [nom_ar, prenom_ar], même ordre que la liste ci-dessus.
const AUTEURS_AR = [
  ["هوغو", "فيكتور"],
  ["كامو", "ألبير"],
  ["دو سانت إكزوبيري", "أنطوان"],
  ["بن جلون", "الطاهر"],
  ["الشرايبي", "إدريس"],
  ["سليماني", "ليلى"],
  ["المرنيسي", "فاطمة"],
  ["هراري", "يوفال نوح"],
  ["هوكينغ", "ستيفن"],
  ["مارتن", "روبرت سي."],
  ["هانت", "أندرو"],
  ["توماس", "ديفيد"],
];

const auteurs = [
  ['Hugo', 'Victor', 'Française'],
  ['Camus', 'Albert', 'Française'],
  ['de Saint-Exupéry', 'Antoine', 'Française'],
  ['Ben Jelloun', 'Tahar', 'Marocaine'],
  ['Chraïbi', 'Driss', 'Marocaine'],
  ['Slimani', 'Leïla', 'Franco-marocaine'],
  ['Mernissi', 'Fatima', 'Marocaine'],
  ['Harari', 'Yuval Noah', 'Israélienne'],
  ['Hawking', 'Stephen', 'Britannique'],
  ['Martin', 'Robert C.', 'Américaine'],
  ['Hunt', 'Andrew', 'Américaine'],
  ['Thomas', 'David', 'Britannique'],
].map(([nom, prenom, nationalite], i) => ({
  id_auteur: i + 1,
  nom,
  nom_ar: AUTEURS_AR[i][0],
  prenom,
  prenom_ar: AUTEURS_AR[i][1],
  nationalite,
}));
const AU = {
  hugo: 1, camus: 2, saintex: 3, benjelloun: 4, chraibi: 5, slimani: 6,
  mernissi: 7, harari: 8, hawking: 9, martin: 10, hunt: 11, thomas: 12,
};

// =============================================================================
//  LIVRES : [titre, auteurs, catégorie, éditeur, année, prix, stock, nb exemplaires, description]
// =============================================================================
const LIVRES = [
  ['Les Misérables', [AU.hugo], 'Roman', ED.gallimard, 1862, 120, 8, 3,
    'La rédemption de Jean Valjean, ancien forçat, dans la France du XIXe siècle.'],
  ['Notre-Dame de Paris', [AU.hugo], 'Roman', ED.gallimard, 1831, 95, 5, 2,
    'Quasimodo, Esmeralda et Frollo dans le Paris médiéval, à l’ombre de la cathédrale.'],
  ['Le Dernier Jour d’un condamné', [AU.hugo], 'Roman', null, 1829, null, 0, 1,
    'Le journal des dernières heures d’un condamné à mort, plaidoyer contre la peine capitale.'],
  ['L’Étranger', [AU.camus], 'Roman', ED.gallimard, 1942, 70, 12, 4,
    'Meursault, homme indifférent au monde, commet un meurtre sur une plage d’Alger.'],
  ['La Peste', [AU.camus], 'Roman', ED.gallimard, 1947, 85, 6, 3,
    'Une épidémie frappe Oran : chronique de la solidarité face à l’absurde.'],
  ['Le Mythe de Sisyphe', [AU.camus], 'Philosophie', ED.gallimard, 1942, 75, 4, 2,
    'Essai sur l’absurde : « il faut imaginer Sisyphe heureux ».'],
  ['L’Homme révolté', [AU.camus], 'Philosophie', ED.gallimard, 1951, null, 0, 1,
    'Réflexion sur la révolte, de la métaphysique à l’histoire.'],
  ['Le Petit Prince', [AU.saintex], 'Jeunesse', ED.gallimard, 1943, 60, 15, 4,
    'Un aviateur échoué dans le désert rencontre un petit prince venu d’une autre planète.'],
  ['Vol de nuit', [AU.saintex], 'Roman', ED.gallimard, 1931, null, 0, 1,
    'Les pilotes de l’Aéropostale affrontent la nuit au-dessus de l’Amérique du Sud.'],
  ['Terre des hommes', [AU.saintex], 'Philosophie', ED.gallimard, 1939, 65, 3, 1,
    'Récits et méditations d’un aviateur sur l’amitié, le devoir et le sens de la vie.'],
  ['L’Enfant de sable', [AU.benjelloun], 'Roman', ED.seuil, 1985, 80, 7, 3,
    'Ahmed, huitième fille élevée comme un garçon dans le Maroc traditionnel.'],
  ['La Nuit sacrée', [AU.benjelloun], 'Roman', ED.seuil, 1987, 80, 4, 2,
    'Suite de L’Enfant de sable, prix Goncourt 1987.'],
  ['Le Racisme expliqué à ma fille', [AU.benjelloun], 'Jeunesse', ED.seuil, 1998, 50, 10, 2,
    'Un dialogue entre un père et sa fille pour comprendre et combattre le racisme.'],
  ['L’Islam expliqué aux enfants', [AU.benjelloun], 'Jeunesse', ED.seuil, 2002, 50, 6, 1,
    'Une présentation claire et accessible de l’islam et de sa civilisation.'],
  ['Le Passé simple', [AU.chraibi], 'Roman', ED.fennec, 1954, 65, 5, 2,
    'La révolte d’un jeune Marocain contre l’autorité paternelle, roman fondateur.'],
  ['La Civilisation, ma Mère !…', [AU.chraibi], 'Roman', null, 1972, null, 0, 1,
    'L’émancipation joyeuse d’une mère marocaine découvrant le monde moderne.'],
  ['Chanson douce', [AU.slimani], 'Roman', ED.gallimard, 2016, 90, 9, 3,
    'Une nounou parfaite, un drame annoncé. Prix Goncourt 2016.'],
  ['Le Pays des autres', [AU.slimani], 'Roman', ED.gallimard, 2020, 110, 6, 2,
    'Mathilde, Alsacienne, suit son mari marocain à Meknès après la guerre.'],
  ['Dans le jardin de l’ogre', [AU.slimani], 'Roman', ED.gallimard, 2014, null, 0, 1,
    'Le portrait d’une femme dévorée par une addiction secrète.'],
  ['Le Harem politique', [AU.mernissi], 'Histoire', ED.albin, 1987, 85, 3, 2,
    'Le Prophète et les femmes : une relecture des sources de l’islam.'],
  ['Rêves de femmes', [AU.mernissi], 'Histoire', ED.fennec, 1996, 80, 4, 2,
    'Une enfance dans un harem de Fès, entre tradition et désir de liberté.'],
  ['Sapiens : une brève histoire de l’humanité', [AU.harari], 'Histoire', ED.albin, 2015, 150, 10, 4,
    'De l’apparition d’Homo sapiens à la révolution scientifique.'],
  ['Homo Deus : une brève histoire de l’avenir', [AU.harari], 'Philosophie', ED.albin, 2017, 150, 5, 2,
    'Quels défis attendent l’humanité au XXIe siècle ?'],
  ['Une brève histoire du temps', [AU.hawking], 'Science', ED.flammarion, 1988, 95, 6, 2,
    'Du Big Bang aux trous noirs, la cosmologie expliquée à tous.'],
  ['Y a-t-il un grand architecte dans l’Univers ?', [AU.hawking], 'Science', ED.flammarion, 2010, 110, 0, 1,
    'La physique moderne face à la question de l’origine de l’Univers.'],
  ['Brèves réponses aux grandes questions', [AU.hawking], 'Science', ED.flammarion, 2018, 120, 4, 1,
    'Le dernier livre de Stephen Hawking : Dieu, l’IA, le futur de l’humanité.'],
  ['Coder proprement', [AU.martin], 'Informatique', ED.pearson, 2008, 380, 5, 3,
    'Les principes et bonnes pratiques pour écrire un code lisible et maintenable.'],
  ['Architecture logicielle propre', [AU.martin], 'Informatique', ED.pearson, 2017, 420, 3, 1,
    'Les règles universelles de l’architecture logicielle.'],
  ['The Pragmatic Programmer', [AU.hunt, AU.thomas], 'Informatique', ED.pearson, 1999, 450, 2, 2,
    'De compagnon à maître : conseils intemporels pour les développeurs.'],
  ['Programming Ruby', [AU.thomas, AU.hunt], 'Informatique', null, 2004, null, 0, 1,
    'Le guide de référence du langage Ruby, surnommé « le Pickaxe ».'],
];

// Titres arabes (brouillon, à relire par un locuteur) : index = position dans LIVRES.
const TITRES_AR = [
  "البؤساء",
  "أحدب نوتردام",
  "آخر أيام محكوم بالإعدام",
  "الغريب",
  "الطاعون",
  "أسطورة سيزيف",
  "الإنسان المتمرد",
  "الأمير الصغير",
  "رحلة الليل",
  "أرض البشر",
  "ابن الرمال",
  "الليلة المقدسة",
  "العنصرية كما أشرحها لابنتي",
  "الإسلام كما أشرحه للأطفال",
  "الماضي البسيط",
  "الحضارة يا أمي!…",
  "أغنية هادئة",
  "بلاد الآخرين",
  "في حديقة الغول",
  "الحريم السياسي",
  "أحلام نساء",
  "سابيينس: موجز تاريخ الإنسانية",
  "هوموديوس: موجز تاريخ المستقبل",
  "موجز تاريخ الزمن",
  "هل يوجد مهندس عظيم في الكون؟",
  "إجابات موجزة عن الأسئلة الكبرى",
  "البرمجة بإتقان",
  "هندسة البرمجيات النظيفة",
  "المبرمج البراغماتي",
  "برمجة روبي",
];

// Descriptions arabes (brouillon, à relire) : index = position dans LIVRES.
const DESCRIPTIONS_AR = [
  "ارتقاء جان فالجان، السجين السابق، في فرنسا في القرن التاسع عشر.",
  "كازيمودو وإسمرالدا وفرولو في باريس العصور الوسطى، في ظل الكاتدرائية.",
  "يوميات آخر ساعات محكوم بالإعدام، ومرافعة ضد عقوبة الإعدام.",
  "ميرسو، رجل لامبالٍ بالعالم، يرتكب جريمة قتل على شاطئ الجزائر العاصمة.",
  "وباء يضرب وهران: سجل للتضامن في مواجهة العبث.",
  "مقال عن العبث: « يجب أن نتخيل سيزيف سعيداً ».",
  "تأمل في الثورة، من الميتافيزيقا إلى التاريخ.",
  "طيار تحطّمت طائرته في الصحراء يلتقي بالأمير الصغير القادم من كوكب آخر.",
  "طيارو شركة البريد الجوي يواجهون الليل فوق أمريكا الجنوبية.",
  "قصص وتأملات طيار عن الصداقة والواجب ومعنى الحياة.",
  "أحمد، الابنة الثامنة التي رُبّيت كصبي في المغرب التقليدي.",
  "تتمة « ابن الرمال »، الحائزة على جائزة غونكور 1987.",
  "حوار بين أب وابنته لفهم العنصرية ومحاربتها.",
  "عرض واضح ومبسّط للإسلام وحضارته.",
  "تمرّد شاب مغربي على سلطة الأب، رواية مؤسِّسة.",
  "تحرّر مرح لأم مغربية تكتشف العالم الحديث.",
  "مربية مثالية ومأساة معلنة. الحائزة على جائزة غونكور 2016.",
  "ماتيلد، الألزاسية، تتبع زوجها المغربي إلى مكناس بعد الحرب.",
  "صورة امرأة تفترسها إدمان خفي.",
  "النبي والنساء: قراءة جديدة لمصادر الإسلام.",
  "طفولة في حريم فاس، بين التقاليد والرغبة في الحرية.",
  "من ظهور الإنسان العاقل حتى الثورة العلمية.",
  "ما التحديات التي تنتظر البشرية في القرن الحادي والعشرين؟",
  "من الانفجار الكبير إلى الثقوب السوداء: علم الكونيات مشروحاً للجميع.",
  "الفيزياء الحديثة أمام سؤال أصل الكون.",
  "آخر كتاب لستيفن هوكينغ: الله، الذكاء الاصطناعي ومستقبل البشرية.",
  "مبادئ وممارسات جيدة لكتابة شيفرة واضحة وقابلة للصيانة.",
  "القواعد العامة لهندسة البرمجيات.",
  "من متدرّب إلى معلّم: نصائح خالدة للمطورين.",
  "الدليل المرجعي للغة روبي، المعروف باسم « Pickaxe ».",
];

const livres = LIVRES.map(
  ([titre, auteursIds, cat, id_editeur, annee, prix, stock, nb, description], i) => ({
    id_livre: i + 1,
    isbn: isbn13(i + 1),
    titre,
    titre_ar: TITRES_AR[i],
    description,
    description_ar: DESCRIPTIONS_AR[i],
    quantite_totale: nb,
    annee_publication: annee,
    prix_vente: prix,
    stock_vente: stock,
    id_editeur,
    id_categorie: CAT[cat],
    auteurs: auteursIds,
  }),
);

/** Code-barres d'un exemplaire : BIB-<id livre sur 3 chiffres>-<n° sur 2 chiffres>. */
const cb = (idLivre, n) => `BIB-${String(idLivre).padStart(3, '0')}-${String(n).padStart(2, '0')}`;

// =============================================================================
//  UTILISATEURS : [nom, prénom, email, rôle, téléphone, inscription (offset), actif]
// =============================================================================
// Noms arabes (brouillon, à relire) : [nom_ar, prenom_ar], même ordre que la liste ci-dessous.
const UTILISATEURS_AR = [
  ["بنعلي", "يوسف"],
  ["مارتن", "كلير"],
  ["العمراني", "سلمى"],
  ["دوبوا", "توماس"],
  ["الوزاني", "كريم"],
  ["البناني", "نادية"],
  ["لوفيفر", "إيناس"],
  ["التازي", "عمر"],
  ["حداد", "ياسمين"],
  ["مورو", "لوكاس"],
];

const utilisateurs = [
  ['Benali', 'Youssef', 'admin@exlibris.ma', 'admin', '+212 6 61 23 45 67', -900, true],
  ['Martin', 'Claire', 'claire.martin@exlibris.ma', 'admin', '+212 6 62 34 56 78', -600, true],
  ['El Amrani', 'Salma', 'adherent@exlibris.ma', 'adherent', '+212 6 70 11 22 33', -420, true],
  ['Dubois', 'Thomas', 'thomas.dubois@mail.com', 'adherent', '+33 6 12 34 56 78', -380, true],
  ['Ouazzani', 'Karim', 'karim.ouazzani@mail.ma', 'adherent', '+212 6 55 44 33 22', -300, true],
  ['Bennani', 'Nadia', 'nadia.bennani@mail.ma', 'adherent', null, -260, true],
  ['Lefèvre', 'Inès', 'ines.lefevre@mail.com', 'adherent', '+33 7 98 76 54 32', -200, true],
  ['Tazi', 'Omar', 'omar.tazi@mail.ma', 'adherent', '+212 6 01 02 03 04', -150, true],
  ['Haddad', 'Yasmine', 'yasmine.haddad@mail.ma', 'adherent', '+212 7 10 20 30 40', -90, true],
  ['Moreau', 'Lucas', 'lucas.moreau@mail.com', 'adherent', null, -500, false],
].map(([nom, prenom, email, role, telephone, inscrit, actif], i) => ({
  id_utilisateur: i + 1,
  nom,
  nom_ar: UTILISATEURS_AR[i][0],
  prenom,
  prenom_ar: UTILISATEURS_AR[i][1],
  email,
  mot_de_passe: MOT_DE_PASSE_DEMO,
  role,
  photo_profil: null,
  telephone,
  date_inscription: jour(inscrit),
  actif,
}));

// =============================================================================
//  EMPRUNTS : [utilisateur, code-barres, emprunté le (offset), rendu le (offset | null)]
// =============================================================================
const EMPRUNTS = [
  // En cours, dans les temps
  [3, cb(1, 1), -5, null],
  [3, cb(8, 1), -12, null],
  [4, cb(4, 1), -20, null],
  [5, cb(22, 1), -3, null],
  [6, cb(17, 1), -26, null], // échéance dans 2 jours
  [7, cb(27, 1), -8, null],
  [8, cb(11, 1), -15, null],
  [9, cb(5, 1), -27, null], // échéance demain
  // En cours, EN RETARD
  [3, cb(12, 1), -35, null], // 7 jours de retard
  [4, cb(24, 1), -45, null], // 17 jours
  [5, cb(3, 1), -31, null], // 3 jours (seul exemplaire du livre)
  [6, cb(29, 1), -60, null], // 32 jours
  [8, cb(8, 2), -40, null], // 12 jours
  // Rendus (historique sur plusieurs mois, certains en retard → amende)
  [3, cb(4, 2), -200, -185],
  [3, cb(13, 1), -150, -110], // 12 jours de retard
  [3, cb(17, 2), -90, -70],
  [4, cb(22, 2), -170, -150],
  [4, cb(8, 3), -120, -80], // 12 jours de retard
  [5, cb(4, 3), -100, -75],
  [6, cb(27, 2), -75, -60],
  [7, cb(22, 3), -60, -25], // 7 jours de retard
  [8, cb(5, 2), -55, -30],
  [9, cb(1, 2), -45, -20],
  [10, cb(11, 2), -230, -190], // 12 jours de retard, avant désactivation du compte
  [7, cb(20, 1), -30, -10],
];

const emprunts = EMPRUNTS.map(([id_utilisateur, code_barre, debut, rendu], i) => ({
  id_emprunt: i + 1,
  date_emprunt: jour(debut),
  date_retour_prevue: jour(debut + DUREE_EMPRUNT_JOURS),
  date_retour_effective: rendu === null ? null : jour(rendu),
  id_utilisateur,
  code_barre,
}));

// Amendes : créées au retour pour chaque emprunt rendu en retard.
const AMENDES_PAYEES = new Set([cb(13, 1), cb(11, 2)]);
const amendes = emprunts
  .filter((e) => e.date_retour_effective && e.date_retour_effective > e.date_retour_prevue)
  .map((e, i) => ({
    id_amende: i + 1,
    montant: diffJours(e.date_retour_prevue, e.date_retour_effective) * AMENDE_PAR_JOUR,
    payee: AMENDES_PAYEES.has(e.code_barre),
    id_emprunt: e.id_emprunt,
  }));

// =============================================================================
//  RÉSERVATIONS : [utilisateur, livre, date (offset), statut]
// =============================================================================
const reservations = [
  [5, 8, -4, 'prete'],
  [9, 4, -3, 'prete'],
  [3, 3, -10, 'en_attente'],
  [7, 29, -6, 'en_attente'],
  [6, 9, -2, 'en_attente'],
  [4, 17, -30, 'honoree'],
  [8, 22, -50, 'annulee'],
].map(([id_utilisateur, id_livre, d, statut]) => ({
  id_utilisateur,
  id_livre,
  date_reservation: jour(d),
  statut,
}));

// =============================================================================
//  EXEMPLAIRES : statut déduit des emprunts et réservations (cohérence garantie)
// =============================================================================
const ETATS = ['neuf', 'bon', 'bon', 'use', 'bon', 'abime'];
const PERDUS = new Set([cb(5, 3), cb(22, 4)]);
/** Exemplaires mis de côté pour les réservations « prête ». */
const MIS_DE_COTE = new Set([cb(8, 4), cb(4, 4)]);
const empruntes = new Set(emprunts.filter((e) => !e.date_retour_effective).map((e) => e.code_barre));

const exemplaires = livres.flatMap((l) =>
  Array.from({ length: l.quantite_totale }, (_, k) => {
    const code_barre = cb(l.id_livre, k + 1);
    const statut = empruntes.has(code_barre)
      ? 'emprunte'
      : PERDUS.has(code_barre)
        ? 'perdu'
        : MIS_DE_COTE.has(code_barre)
          ? 'reserve'
          : 'disponible';
    const etat = l.annee_publication >= 2015 && k === 0 ? 'neuf' : ETATS[(l.id_livre + k) % ETATS.length];
    return { code_barre, etat, statut, id_livre: l.id_livre };
  }),
);

// =============================================================================
//  PANIERS ET COMMANDES
// =============================================================================
const paniers = [
  { id_panier: 1, statut: 'actif', date_creation: jour(-1), id_utilisateur: 3 },
  { id_panier: 2, statut: 'valide', date_creation: jour(-21), id_utilisateur: 4 },
  { id_panier: 3, statut: 'abandonne', date_creation: jour(-60), id_utilisateur: 5 },
];
const lignes_panier = [
  { id_panier: 1, id_livre: 18, type_action: 'achat', quantite: 1 },
  { id_panier: 1, id_livre: 26, type_action: 'achat', quantite: 2 },
  { id_panier: 1, id_livre: 23, type_action: 'reservation', quantite: 1 },
  { id_panier: 2, id_livre: 22, type_action: 'achat', quantite: 1 },
  { id_panier: 3, id_livre: 6, type_action: 'achat', quantite: 1 },
];

// [utilisateur, date (offset), heure, statut, [[livre, quantité, prix unitaire copié]]]
const COMMANDES = [
  // Prix de Chanson douce passé de 85 à 90 depuis : le prix copié reste 85 (règle 8).
  [3, -40, '10:15', 'livree', [[17, 1, 85], [8, 2, 60]]],
  [4, -20, '16:42', 'expediee', [[22, 1, 150]]],
  [5, -8, '09:05', 'payee', [[27, 1, 380], [29, 1, 450]]],
  [6, -2, '18:30', 'en_attente', [[4, 1, 70]]],
  [7, -15, '12:00', 'annulee', [[11, 2, 80]]],
];
const commandes = [];
const lignes_commande = [];
COMMANDES.forEach(([id_utilisateur, d, heure, statut, lignes], i) => {
  const id_commande = i + 1;
  lignes.forEach(([id_livre, quantite, prix_unitaire]) =>
    lignes_commande.push({ id_commande, id_livre, quantite, prix_unitaire }),
  );
  commandes.push({
    id_commande,
    date_commande: jourHeure(d, heure),
    statut,
    montant_total: lignes.reduce((s, [, q, p]) => s + q * p, 0),
    id_utilisateur,
  });
});

const db = {
  _meta: { date_reference: jour(0) },
  utilisateurs,
  categories,
  editeurs,
  auteurs,
  livres,
  exemplaires,
  emprunts,
  amendes,
  reservations,
  paniers,
  lignes_panier,
  commandes,
  lignes_commande,
};

// =============================================================================
//  VÉRIFICATIONS (clés étrangères + règles de gestion)
// =============================================================================
const erreurs = [];
const check = (cond, msg) => cond || erreurs.push(msg);
const ids = (arr, key) => new Set(arr.map((x) => x[key]));
const unique = (arr, keyFn, nom) =>
  check(new Set(arr.map(keyFn)).size === arr.length, `Doublon dans ${nom}`);

const idsU = ids(utilisateurs, 'id_utilisateur');
const idsL = ids(livres, 'id_livre');
const idsA = ids(auteurs, 'id_auteur');
const idsE = ids(editeurs, 'id_editeur');
const idsC = ids(categories, 'id_categorie');
const idsX = ids(exemplaires, 'code_barre');
const idsEmp = ids(emprunts, 'id_emprunt');
const idsP = ids(paniers, 'id_panier');
const idsCmd = ids(commandes, 'id_commande');
const userById = new Map(utilisateurs.map((u) => [u.id_utilisateur, u]));
const livreById = new Map(livres.map((l) => [l.id_livre, l]));

unique(utilisateurs, (u) => u.email, 'utilisateurs.email');
unique(livres, (l) => l.isbn, 'livres.isbn');
unique(categories, (c) => c.nom, 'categories.nom');
unique(exemplaires, (x) => x.code_barre, 'exemplaires.code_barre');
unique(reservations, (r) => `${r.id_utilisateur}-${r.id_livre}`, 'reservations (PK)');
unique(lignes_panier, (l) => `${l.id_panier}-${l.id_livre}`, 'lignes_panier (règle 6)');
unique(lignes_commande, (l) => `${l.id_commande}-${l.id_livre}`, 'lignes_commande (PK)');

livres.forEach((l) => {
  check(l.auteurs.length >= 1 && l.auteurs.every((a) => idsA.has(a)), `Livre ${l.id_livre} : auteurs`);
  check(l.id_editeur === null || idsE.has(l.id_editeur), `Livre ${l.id_livre} : éditeur`);
  check(l.id_categorie === null || idsC.has(l.id_categorie), `Livre ${l.id_livre} : catégorie`);
  check(
    exemplaires.filter((x) => x.id_livre === l.id_livre).length === l.quantite_totale,
    `Livre ${l.id_livre} : quantite_totale ≠ nb exemplaires`,
  );
  check(l.prix_vente !== null || l.stock_vente === 0, `Livre ${l.id_livre} : stock sans prix`);
});
check(exemplaires.length === 60, `60 exemplaires attendus (${exemplaires.length})`);
check(emprunts.length === 25, `25 emprunts attendus (${emprunts.length})`);

emprunts.forEach((e) => {
  check(idsU.has(e.id_utilisateur), `Emprunt ${e.id_emprunt} : utilisateur`);
  check(userById.get(e.id_utilisateur)?.role === 'adherent', `Emprunt ${e.id_emprunt} : pas un adhérent`);
  check(idsX.has(e.code_barre), `Emprunt ${e.id_emprunt} : exemplaire ${e.code_barre}`);
  check(e.date_retour_prevue >= e.date_emprunt, `Emprunt ${e.id_emprunt} : règle 4`);
  check(
    !e.date_retour_effective || e.date_retour_effective >= e.date_emprunt,
    `Emprunt ${e.id_emprunt} : retour avant emprunt`,
  );
});
// Règle 3 : un seul emprunt non rendu par exemplaire, et statut cohérent
const ouverts = emprunts.filter((e) => !e.date_retour_effective);
unique(ouverts, (e) => e.code_barre, 'emprunts non rendus par exemplaire (règle 3)');
exemplaires.forEach((x) =>
  check(
    (x.statut === 'emprunte') === ouverts.some((e) => e.code_barre === x.code_barre),
    `Exemplaire ${x.code_barre} : statut « emprunte » incohérent`,
  ),
);
check(
  ouverts.some((e) => e.date_retour_prevue < jour(0)),
  'Aucun emprunt en retard dans le jeu de données',
);

amendes.forEach((a) => check(idsEmp.has(a.id_emprunt), `Amende ${a.id_amende} : emprunt`));
reservations.forEach((r) => {
  check(idsU.has(r.id_utilisateur) && idsL.has(r.id_livre), `Réservation ${r.id_utilisateur}/${r.id_livre}`);
});
check(
  exemplaires.filter((x) => x.statut === 'reserve').length ===
    reservations.filter((r) => r.statut === 'prete').length,
  'Nb exemplaires « reserve » ≠ nb réservations « prete »',
);

paniers.forEach((p) => check(idsU.has(p.id_utilisateur), `Panier ${p.id_panier} : utilisateur`));
// Règle 5 : un seul panier actif par utilisateur
unique(paniers.filter((p) => p.statut === 'actif'), (p) => p.id_utilisateur, 'paniers actifs (règle 5)');
lignes_panier.forEach((l) => {
  check(idsP.has(l.id_panier) && idsL.has(l.id_livre), `Ligne panier ${l.id_panier}/${l.id_livre}`);
  check(l.type_action !== 'reservation' || l.quantite === 1, `Ligne panier ${l.id_panier}/${l.id_livre} : règle 6`);
  check(
    l.type_action !== 'achat' || livreById.get(l.id_livre)?.prix_vente !== null,
    `Ligne panier ${l.id_panier}/${l.id_livre} : livre non vendu`,
  );
});
commandes.forEach((c) => {
  const lignes = lignes_commande.filter((l) => l.id_commande === c.id_commande);
  check(idsU.has(c.id_utilisateur), `Commande ${c.id_commande} : utilisateur`);
  check(userById.get(c.id_utilisateur)?.actif, `Commande ${c.id_commande} : adhérent inactif`);
  check(lignes.length >= 1, `Commande ${c.id_commande} : règle 7 (au moins un livre)`);
  check(
    c.montant_total === lignes.reduce((s, l) => s + l.quantite * l.prix_unitaire, 0),
    `Commande ${c.id_commande} : règle 7 (montant_total)`,
  );
});
lignes_commande.forEach((l) =>
  check(idsCmd.has(l.id_commande) && idsL.has(l.id_livre), `Ligne commande ${l.id_commande}/${l.id_livre}`),
);

if (erreurs.length) {
  console.error('❌ Jeu de données incohérent :\n - ' + erreurs.join('\n - '));
  process.exit(1);
}

writeFileSync(OUTPUT, JSON.stringify(db, null, 2) + '\n', 'utf8');
console.log(`✔ db.json généré (référence ${jour(0)}) → ${OUTPUT}`);
console.log(
  Object.entries(db)
    .filter(([k]) => k !== '_meta')
    .map(([k, v]) => `   ${k.padEnd(16)} ${v.length}`)
    .join('\n'),
);
