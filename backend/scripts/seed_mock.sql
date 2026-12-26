-- Données de démonstration Ex Libris (MySQL) : même jeu que src/assets/mock/db.json.
-- Généré par frontend/scripts/generate-mock-sql.mjs. Ne pas modifier à la main.
--
-- Ordre d'utilisation :
--   1. cd backend && uv run alembic upgrade head     (schéma à jour)
--   2. mysql -u <utilisateur> -p <base> < scripts/seed_mock.sql
--
-- ATTENTION : ce script VIDE les tables listées ci-dessous avant d'insérer les données.
-- Mot de passe de tous les comptes de démonstration : password123
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE favori;
TRUNCATE TABLE jeton_rafraichissement;
TRUNCATE TABLE ligne_commande;
TRUNCATE TABLE commande;
TRUNCATE TABLE ligne_panier;
TRUNCATE TABLE panier;
TRUNCATE TABLE reservation;
TRUNCATE TABLE amende;
TRUNCATE TABLE emprunt;
TRUNCATE TABLE livre_auteur;
TRUNCATE TABLE exemplaire;
TRUNCATE TABLE livre;
TRUNCATE TABLE auteur;
TRUNCATE TABLE editeur;
TRUNCATE TABLE categorie;
TRUNCATE TABLE utilisateur;

-- Catégories
INSERT INTO categorie (id_categorie, nom_fr, nom_ar) VALUES
  (1, 'Roman', NULL),
  (2, 'Science', NULL),
  (3, 'Histoire', NULL),
  (4, 'Informatique', NULL),
  (5, 'Philosophie', NULL),
  (6, 'Jeunesse', NULL);

-- Éditeurs
INSERT INTO editeur (id_editeur, nom_fr, nom_ar, pays) VALUES
  (1, 'Gallimard', NULL, 'France'),
  (2, 'Éditions du Seuil', NULL, 'France'),
  (3, 'Albin Michel', NULL, 'France'),
  (4, 'Flammarion', NULL, 'France'),
  (5, 'Éditions Le Fennec', NULL, 'Maroc'),
  (6, 'Pearson', NULL, 'Royaume-Uni');

-- Auteurs
INSERT INTO auteur (id_auteur, nom_fr, prenom_fr, nom_ar, prenom_ar, nationalite) VALUES
  (1, 'Hugo', 'Victor', 'هوغو', 'فيكتور', 'Française'),
  (2, 'Camus', 'Albert', 'كامو', 'ألبير', 'Française'),
  (3, 'de Saint-Exupéry', 'Antoine', 'دو سانت إكزوبيري', 'أنطوان', 'Française'),
  (4, 'Ben Jelloun', 'Tahar', 'بن جلون', 'الطاهر', 'Marocaine'),
  (5, 'Chraïbi', 'Driss', 'الشرايبي', 'إدريس', 'Marocaine'),
  (6, 'Slimani', 'Leïla', 'سليماني', 'ليلى', 'Franco-marocaine'),
  (7, 'Mernissi', 'Fatima', 'المرنيسي', 'فاطمة', 'Marocaine'),
  (8, 'Harari', 'Yuval Noah', 'هراري', 'يوفال نوح', 'Israélienne'),
  (9, 'Hawking', 'Stephen', 'هوكينغ', 'ستيفن', 'Britannique'),
  (10, 'Martin', 'Robert C.', 'مارتن', 'روبرت سي.', 'Américaine'),
  (11, 'Hunt', 'Andrew', 'هانت', 'أندرو', 'Américaine'),
  (12, 'Thomas', 'David', 'توماس', 'ديفيد', 'Britannique');

-- Utilisateurs
INSERT INTO utilisateur (id_utilisateur, nom_fr, nom_ar, prenom_fr, prenom_ar, email, mot_de_passe_hash, role, pic_profile, telephone, date_inscription, actif, doit_changer_mot_de_passe) VALUES
  (1, 'Benali', NULL, 'Youssef', NULL, 'admin@exlibris.ma', '$2b$12$KIU6E5g0lHEK27F9oetbJOUSskzFit2HkffuOEpqih0iLmULWy5kG', 'admin', NULL, '+212 6 61 23 45 67', '2024-06-22', 1, 0),
  (2, 'Martin', NULL, 'Claire', NULL, 'claire.martin@exlibris.ma', '$2b$12$KIU6E5g0lHEK27F9oetbJOUSskzFit2HkffuOEpqih0iLmULWy5kG', 'admin', NULL, '+212 6 62 34 56 78', '2025-04-18', 1, 0),
  (3, 'El Amrani', NULL, 'Salma', NULL, 'adherent@exlibris.ma', '$2b$12$KIU6E5g0lHEK27F9oetbJOUSskzFit2HkffuOEpqih0iLmULWy5kG', 'adherent', NULL, '+212 6 70 11 22 33', '2025-10-15', 1, 0),
  (4, 'Dubois', NULL, 'Thomas', NULL, 'thomas.dubois@mail.com', '$2b$12$KIU6E5g0lHEK27F9oetbJOUSskzFit2HkffuOEpqih0iLmULWy5kG', 'adherent', NULL, '+33 6 12 34 56 78', '2025-11-24', 1, 0),
  (5, 'Ouazzani', NULL, 'Karim', NULL, 'karim.ouazzani@mail.ma', '$2b$12$KIU6E5g0lHEK27F9oetbJOUSskzFit2HkffuOEpqih0iLmULWy5kG', 'adherent', NULL, '+212 6 55 44 33 22', '2026-02-12', 1, 0),
  (6, 'Bennani', NULL, 'Nadia', NULL, 'nadia.bennani@mail.ma', '$2b$12$KIU6E5g0lHEK27F9oetbJOUSskzFit2HkffuOEpqih0iLmULWy5kG', 'adherent', NULL, NULL, '2026-03-24', 1, 0),
  (7, 'Lefèvre', NULL, 'Inès', NULL, 'ines.lefevre@mail.com', '$2b$12$KIU6E5g0lHEK27F9oetbJOUSskzFit2HkffuOEpqih0iLmULWy5kG', 'adherent', NULL, '+33 7 98 76 54 32', '2026-05-23', 1, 0),
  (8, 'Tazi', NULL, 'Omar', NULL, 'omar.tazi@mail.ma', '$2b$12$KIU6E5g0lHEK27F9oetbJOUSskzFit2HkffuOEpqih0iLmULWy5kG', 'adherent', NULL, '+212 6 01 02 03 04', '2026-07-12', 1, 0),
  (9, 'Haddad', NULL, 'Yasmine', NULL, 'yasmine.haddad@mail.ma', '$2b$12$KIU6E5g0lHEK27F9oetbJOUSskzFit2HkffuOEpqih0iLmULWy5kG', 'adherent', NULL, '+212 7 10 20 30 40', '2026-09-10', 1, 0),
  (10, 'Moreau', NULL, 'Lucas', NULL, 'lucas.moreau@mail.com', '$2b$12$KIU6E5g0lHEK27F9oetbJOUSskzFit2HkffuOEpqih0iLmULWy5kG', 'adherent', NULL, NULL, '2025-07-27', 0, 0);

-- Livres
INSERT INTO livre (id_livre, isbn, titre_fr, titre_ar, description_fr, description_ar, quantite_totale, annee_publication, prix_vente, stock_vente, id_editeur, id_categorie) VALUES
  (1, '9782089193132', 'Les Misérables', 'البؤساء', 'La rédemption de Jean Valjean, ancien forçat, dans la France du XIXe siècle.', 'ارتقاء جان فالجان، السجين السابق، في فرنسا في القرن التاسع عشر.', 3, 1862, 120, 8, 1, 1),
  (2, '9782078386279', 'Notre-Dame de Paris', 'أحدب نوتردام', 'Quasimodo, Esmeralda et Frollo dans le Paris médiéval, à l’ombre de la cathédrale.', 'كازيمودو وإسمرالدا وفرولو في باريس العصور الوسطى، في ظل الكاتدرائية.', 2, 1831, 95, 5, 1, 1),
  (3, '9782097579409', 'Le Dernier Jour d’un condamné', 'آخر أيام محكوم بالإعدام', 'Le journal des dernières heures d’un condamné à mort, plaidoyer contre la peine capitale.', 'يوميات آخر ساعات محكوم بالإعدام، ومرافعة ضد عقوبة الإعدام.', 1, 1829, NULL, 0, NULL, 1),
  (4, '9782086772545', 'L’Étranger', 'الغريب', 'Meursault, homme indifférent au monde, commet un meurtre sur une plage d’Alger.', 'ميرسو، رجل لامبالٍ بالعالم، يرتكب جريمة قتل على شاطئ الجزائر العاصمة.', 4, 1942, 70, 12, 1, 1),
  (5, '9782075965682', 'La Peste', 'الطاعون', 'Une épidémie frappe Oran : chronique de la solidarité face à l’absurde.', 'وباء يضرب وهران: سجل للتضامن في مواجهة العبث.', 3, 1947, 85, 6, 1, 1),
  (6, '9782095158811', 'Le Mythe de Sisyphe', 'أسطورة سيزيف', 'Essai sur l’absurde : « il faut imaginer Sisyphe heureux ».', 'مقال عن العبث: « يجب أن نتخيل سيزيف سعيداً ».', 2, 1942, 75, 4, 1, 5),
  (7, '9782084351957', 'L’Homme révolté', 'الإنسان المتمرد', 'Réflexion sur la révolte, de la métaphysique à l’histoire.', 'تأمل في الثورة، من الميتافيزيقا إلى التاريخ.', 1, 1951, NULL, 0, 1, 5),
  (8, '9782073545091', 'Le Petit Prince', 'الأمير الصغير', 'Un aviateur échoué dans le désert rencontre un petit prince venu d’une autre planète.', 'طيار تحطّمت طائرته في الصحراء يلتقي بالأمير الصغير القادم من كوكب آخر.', 4, 1943, 60, 15, 1, 6),
  (9, '9782092738221', 'Vol de nuit', 'رحلة الليل', 'Les pilotes de l’Aéropostale affrontent la nuit au-dessus de l’Amérique du Sud.', 'طيارو شركة البريد الجوي يواجهون الليل فوق أمريكا الجنوبية.', 1, 1931, NULL, 0, 1, 1),
  (10, '9782081931367', 'Terre des hommes', 'أرض البشر', 'Récits et méditations d’un aviateur sur l’amitié, le devoir et le sens de la vie.', 'قصص وتأملات طيار عن الصداقة والواجب ومعنى الحياة.', 1, 1939, 65, 3, 1, 5),
  (11, '9782071124502', 'L’Enfant de sable', 'ابن الرمال', 'Ahmed, huitième fille élevée comme un garçon dans le Maroc traditionnel.', 'أحمد، الابنة الثامنة التي رُبّيت كصبي في المغرب التقليدي.', 3, 1985, 80, 7, 2, 1),
  (12, '9782090317633', 'La Nuit sacrée', 'الليلة المقدسة', 'Suite de L’Enfant de sable, prix Goncourt 1987.', 'تتمة « ابن الرمال »، الحائزة على جائزة غونكور 1987.', 2, 1987, 80, 4, 2, 1),
  (13, '9782079510772', 'Le Racisme expliqué à ma fille', 'العنصرية كما أشرحها لابنتي', 'Un dialogue entre un père et sa fille pour comprendre et combattre le racisme.', 'حوار بين أب وابنته لفهم العنصرية ومحاربتها.', 2, 1998, 50, 10, 2, 6),
  (14, '9782098703902', 'L’Islam expliqué aux enfants', 'الإسلام كما أشرحه للأطفال', 'Une présentation claire et accessible de l’islam et de sa civilisation.', 'عرض واضح ومبسّط للإسلام وحضارته.', 1, 2002, 50, 6, 2, 6),
  (15, '9782087897049', 'Le Passé simple', 'الماضي البسيط', 'La révolte d’un jeune Marocain contre l’autorité paternelle, roman fondateur.', 'تمرّد شاب مغربي على سلطة الأب، رواية مؤسِّسة.', 2, 1954, 65, 5, 5, 1),
  (16, '9782077090184', 'La Civilisation, ma Mère !…', 'الحضارة يا أمي!…', 'L’émancipation joyeuse d’une mère marocaine découvrant le monde moderne.', 'تحرّر مرح لأم مغربية تكتشف العالم الحديث.', 1, 1972, NULL, 0, NULL, 1),
  (17, '9782096283314', 'Chanson douce', 'أغنية هادئة', 'Une nounou parfaite, un drame annoncé. Prix Goncourt 2016.', 'مربية مثالية ومأساة معلنة. الحائزة على جائزة غونكور 2016.', 3, 2016, 90, 9, 1, 1),
  (18, '9782085476451', 'Le Pays des autres', 'بلاد الآخرين', 'Mathilde, Alsacienne, suit son mari marocain à Meknès après la guerre.', 'ماتيلد، الألزاسية، تتبع زوجها المغربي إلى مكناس بعد الحرب.', 2, 2020, 110, 6, 1, 1),
  (19, '9782074669598', 'Dans le jardin de l’ogre', 'في حديقة الغول', 'Le portrait d’une femme dévorée par une addiction secrète.', 'صورة امرأة تفترسها إدمان خفي.', 1, 2014, NULL, 0, 1, 1),
  (20, '9782093862727', 'Le Harem politique', 'الحريم السياسي', 'Le Prophète et les femmes : une relecture des sources de l’islam.', 'النبي والنساء: قراءة جديدة لمصادر الإسلام.', 2, 1987, 85, 3, 3, 3),
  (21, '9782083055863', 'Rêves de femmes', 'أحلام نساء', 'Une enfance dans un harem de Fès, entre tradition et désir de liberté.', 'طفولة في حريم فاس، بين التقاليد والرغبة في الحرية.', 2, 1996, 80, 4, 5, 3),
  (22, '9782072249006', 'Sapiens : une brève histoire de l’humanité', 'سابيينس: موجز تاريخ الإنسانية', 'De l’apparition d’Homo sapiens à la révolution scientifique.', 'من ظهور الإنسان العاقل حتى الثورة العلمية.', 4, 2015, 150, 10, 3, 3),
  (23, '9782091442136', 'Homo Deus : une brève histoire de l’avenir', 'هوموديوس: موجز تاريخ المستقبل', 'Quels défis attendent l’humanité au XXIe siècle ?', 'ما التحديات التي تنتظر البشرية في القرن الحادي والعشرين؟', 2, 2017, 150, 5, 3, 5),
  (24, '9782080635273', 'Une brève histoire du temps', 'موجز تاريخ الزمن', 'Du Big Bang aux trous noirs, la cosmologie expliquée à tous.', 'من الانفجار الكبير إلى الثقوب السوداء: علم الكونيات مشروحاً للجميع.', 2, 1988, 95, 6, 4, 2),
  (25, '9782099828406', 'Y a-t-il un grand architecte dans l’Univers ?', 'هل يوجد مهندس عظيم في الكون؟', 'La physique moderne face à la question de l’origine de l’Univers.', 'الفيزياء الحديثة أمام سؤال أصل الكون.', 1, 2010, 110, 0, 4, 2),
  (26, '9782089021541', 'Brèves réponses aux grandes questions', 'إجابات موجزة عن الأسئلة الكبرى', 'Le dernier livre de Stephen Hawking : Dieu, l’IA, le futur de l’humanité.', 'آخر كتاب لستيفن هوكينغ: الله، الذكاء الاصطناعي ومستقبل البشرية.', 1, 2018, 120, 4, 4, 2),
  (27, '9782078214688', 'Coder proprement', 'البرمجة بإتقان', 'Les principes et bonnes pratiques pour écrire un code lisible et maintenable.', 'مبادئ وممارسات جيدة لكتابة شيفرة واضحة وقابلة للصيانة.', 3, 2008, 380, 5, 6, 4),
  (28, '9782097407818', 'Architecture logicielle propre', 'هندسة البرمجيات النظيفة', 'Les règles universelles de l’architecture logicielle.', 'القواعد العامة لهندسة البرمجيات.', 1, 2017, 420, 3, 6, 4),
  (29, '9782086600954', 'The Pragmatic Programmer', 'المبرمج البراغماتي', 'De compagnon à maître : conseils intemporels pour les développeurs.', 'من متدرّب إلى معلّم: نصائح خالدة للمطورين.', 2, 1999, 450, 2, 6, 4),
  (30, '9782075794091', 'Programming Ruby', 'برمجة روبي', 'Le guide de référence du langage Ruby, surnommé « le Pickaxe ».', 'الدليل المرجعي للغة روبي، المعروف باسم « Pickaxe ».', 1, 2004, NULL, 0, NULL, 4);

-- Liens livre-auteur
INSERT INTO livre_auteur (id_livre, id_auteur) VALUES
  (1, 1),
  (2, 1),
  (3, 1),
  (4, 2),
  (5, 2),
  (6, 2),
  (7, 2),
  (8, 3),
  (9, 3),
  (10, 3),
  (11, 4),
  (12, 4),
  (13, 4),
  (14, 4),
  (15, 5),
  (16, 5),
  (17, 6),
  (18, 6),
  (19, 6),
  (20, 7),
  (21, 7),
  (22, 8),
  (23, 8),
  (24, 9),
  (25, 9),
  (26, 9),
  (27, 10),
  (28, 10),
  (29, 11),
  (29, 12),
  (30, 12),
  (30, 11);

-- Exemplaires
INSERT INTO exemplaire (id_exemplaire, code_barre, etat, statut, id_livre) VALUES
  (1, 'BIB-001-01', 'bon', 'emprunte', 1),
  (2, 'BIB-001-02', 'bon', 'disponible', 1),
  (3, 'BIB-001-03', 'use', 'disponible', 1),
  (4, 'BIB-002-01', 'bon', 'disponible', 2),
  (5, 'BIB-002-02', 'use', 'disponible', 2),
  (6, 'BIB-003-01', 'use', 'emprunte', 3),
  (7, 'BIB-004-01', 'bon', 'emprunte', 4),
  (8, 'BIB-004-02', 'abime', 'disponible', 4),
  (9, 'BIB-004-03', 'neuf', 'disponible', 4),
  (10, 'BIB-004-04', 'bon', 'reserve', 4),
  (11, 'BIB-005-01', 'abime', 'emprunte', 5),
  (12, 'BIB-005-02', 'neuf', 'disponible', 5),
  (13, 'BIB-005-03', 'bon', 'perdu', 5),
  (14, 'BIB-006-01', 'neuf', 'disponible', 6),
  (15, 'BIB-006-02', 'bon', 'disponible', 6),
  (16, 'BIB-007-01', 'bon', 'disponible', 7),
  (17, 'BIB-008-01', 'bon', 'emprunte', 8),
  (18, 'BIB-008-02', 'use', 'emprunte', 8),
  (19, 'BIB-008-03', 'bon', 'disponible', 8),
  (20, 'BIB-008-04', 'abime', 'reserve', 8),
  (21, 'BIB-009-01', 'use', 'disponible', 9),
  (22, 'BIB-010-01', 'bon', 'disponible', 10),
  (23, 'BIB-011-01', 'abime', 'emprunte', 11),
  (24, 'BIB-011-02', 'neuf', 'disponible', 11),
  (25, 'BIB-011-03', 'bon', 'disponible', 11),
  (26, 'BIB-012-01', 'neuf', 'emprunte', 12),
  (27, 'BIB-012-02', 'bon', 'disponible', 12),
  (28, 'BIB-013-01', 'bon', 'disponible', 13),
  (29, 'BIB-013-02', 'bon', 'disponible', 13),
  (30, 'BIB-014-01', 'bon', 'disponible', 14),
  (31, 'BIB-015-01', 'use', 'disponible', 15),
  (32, 'BIB-015-02', 'bon', 'disponible', 15),
  (33, 'BIB-016-01', 'bon', 'disponible', 16),
  (34, 'BIB-017-01', 'neuf', 'emprunte', 17),
  (35, 'BIB-017-02', 'neuf', 'disponible', 17),
  (36, 'BIB-017-03', 'bon', 'disponible', 17),
  (37, 'BIB-018-01', 'neuf', 'disponible', 18),
  (38, 'BIB-018-02', 'bon', 'disponible', 18),
  (39, 'BIB-019-01', 'bon', 'disponible', 19),
  (40, 'BIB-020-01', 'bon', 'disponible', 20),
  (41, 'BIB-020-02', 'use', 'disponible', 20),
  (42, 'BIB-021-01', 'use', 'disponible', 21),
  (43, 'BIB-021-02', 'bon', 'disponible', 21),
  (44, 'BIB-022-01', 'neuf', 'emprunte', 22),
  (45, 'BIB-022-02', 'abime', 'disponible', 22),
  (46, 'BIB-022-03', 'neuf', 'disponible', 22),
  (47, 'BIB-022-04', 'bon', 'perdu', 22),
  (48, 'BIB-023-01', 'neuf', 'disponible', 23),
  (49, 'BIB-023-02', 'neuf', 'disponible', 23),
  (50, 'BIB-024-01', 'neuf', 'emprunte', 24),
  (51, 'BIB-024-02', 'bon', 'disponible', 24),
  (52, 'BIB-025-01', 'bon', 'disponible', 25),
  (53, 'BIB-026-01', 'neuf', 'disponible', 26),
  (54, 'BIB-027-01', 'use', 'emprunte', 27),
  (55, 'BIB-027-02', 'bon', 'disponible', 27),
  (56, 'BIB-027-03', 'abime', 'disponible', 27),
  (57, 'BIB-028-01', 'neuf', 'disponible', 28),
  (58, 'BIB-029-01', 'abime', 'emprunte', 29),
  (59, 'BIB-029-02', 'neuf', 'disponible', 29),
  (60, 'BIB-030-01', 'neuf', 'disponible', 30);

-- Emprunts
INSERT INTO emprunt (id_emprunt, id_utilisateur, id_exemplaire, date_emprunt, date_retour_prevue, date_retour_effective) VALUES
  (1, 3, 1, '2026-12-04', '2027-01-01', NULL),
  (2, 3, 17, '2026-11-27', '2026-12-25', NULL),
  (3, 4, 7, '2026-11-19', '2026-12-17', NULL),
  (4, 5, 44, '2026-12-06', '2027-01-03', NULL),
  (5, 6, 34, '2026-11-13', '2026-12-11', NULL),
  (6, 7, 54, '2026-12-01', '2026-12-29', NULL),
  (7, 8, 23, '2026-11-24', '2026-12-22', NULL),
  (8, 9, 11, '2026-11-12', '2026-12-10', NULL),
  (9, 3, 26, '2026-11-04', '2026-12-02', NULL),
  (10, 4, 50, '2026-10-25', '2026-11-22', NULL),
  (11, 5, 6, '2026-11-08', '2026-12-06', NULL),
  (12, 6, 58, '2026-10-10', '2026-11-07', NULL),
  (13, 8, 18, '2026-10-30', '2026-11-27', NULL),
  (14, 3, 8, '2026-05-23', '2026-06-20', '2026-06-07'),
  (15, 3, 28, '2026-07-12', '2026-08-09', '2026-08-21'),
  (16, 3, 35, '2026-09-10', '2026-10-08', '2026-09-30'),
  (17, 4, 45, '2026-06-22', '2026-07-20', '2026-07-12'),
  (18, 4, 19, '2026-08-11', '2026-09-08', '2026-09-20'),
  (19, 5, 9, '2026-08-31', '2026-09-28', '2026-09-25'),
  (20, 6, 55, '2026-09-25', '2026-10-23', '2026-10-10'),
  (21, 7, 46, '2026-10-10', '2026-11-07', '2026-11-14'),
  (22, 8, 12, '2026-10-15', '2026-11-12', '2026-11-09'),
  (23, 9, 2, '2026-10-25', '2026-11-22', '2026-11-19'),
  (24, 10, 24, '2026-04-23', '2026-05-21', '2026-06-02'),
  (25, 7, 40, '2026-11-09', '2026-12-07', '2026-11-29');

-- Amendes
INSERT INTO amende (id_amende, id_emprunt, montant, payee) VALUES
  (1, 15, 60, 1),
  (2, 18, 60, 0),
  (3, 21, 35, 0),
  (4, 24, 60, 1);

-- Réservations
INSERT INTO reservation (id_utilisateur, id_livre, date_reservation, statut) VALUES
  (5, 8, '2026-12-05', 'prete'),
  (9, 4, '2026-12-06', 'prete'),
  (3, 3, '2026-11-29', 'en_attente'),
  (7, 29, '2026-12-03', 'en_attente'),
  (6, 9, '2026-12-07', 'en_attente'),
  (4, 17, '2026-11-09', 'honoree'),
  (8, 22, '2026-10-20', 'annulee');

-- Paniers
INSERT INTO panier (id_panier, id_utilisateur, statut, date_creation) VALUES
  (1, 3, 'actif', '2026-12-08'),
  (2, 4, 'valide', '2026-11-18'),
  (3, 5, 'abandonne', '2026-10-10');

-- Lignes de panier
INSERT INTO ligne_panier (id_panier, id_livre, type_action, quantite) VALUES
  (1, 18, 'achat', 1),
  (1, 26, 'achat', 2),
  (1, 23, 'reservation', 1),
  (2, 22, 'achat', 1),
  (3, 6, 'achat', 1);

-- Commandes
INSERT INTO commande (id_commande, id_utilisateur, date_commande, statut, montant_total) VALUES
  (1, 3, '2026-10-30T10:15:00', 'livree', 205),
  (2, 4, '2026-11-19T16:42:00', 'expediee', 150),
  (3, 5, '2026-12-01T09:05:00', 'payee', 830),
  (4, 6, '2026-12-07T18:30:00', 'en_attente', 70),
  (5, 7, '2026-11-24T12:00:00', 'annulee', 160);

-- Lignes de commande
INSERT INTO ligne_commande (id_commande, id_livre, quantite, prix_unitaire) VALUES
  (1, 17, 1, 85),
  (1, 8, 2, 60),
  (2, 22, 1, 150),
  (3, 27, 1, 380),
  (3, 29, 1, 450),
  (4, 4, 1, 70),
  (5, 11, 2, 80);

SET FOREIGN_KEY_CHECKS = 1;
