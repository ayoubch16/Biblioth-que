-- =============================================================================
--  Données de démonstration — Ex Libris (bibliothèque)
--
--  À exécuter UNE fois sur la base MySQL du backend, APRÈS les migrations
--  Alembic (les tables doivent exister, schéma 31f856ae6b83).
--
--  ⚠ Ce script VIDE d'abord toutes les tables de données (comptes compris),
--    puis insère le jeu de démo. Ne pas l'exécuter sur des données réelles.
--
--  Comptes (mot de passe de tous les comptes : password123) :
--    root@exlibris.ma       super_admin
--    admin@exlibris.ma      admin
--    adherent@exlibris.ma   adhérent (Salma El Amrani)
--    + 1 admin et 7 adhérents (dont lucas.moreau@mail.com, désactivé)
--
--  Contenu : 30 livres, 60 exemplaires, 25 emprunts, 4 amendes,
--  7 réservations, 5 commandes, 1 panier. Dates calées sur décembre 2026.
-- =============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
START TRANSACTION;

DELETE FROM jeton_rafraichissement;
DELETE FROM favori;
DELETE FROM ligne_commande;
DELETE FROM commande;
DELETE FROM ligne_panier;
DELETE FROM panier;
DELETE FROM reservation;
DELETE FROM amende;
DELETE FROM emprunt;
DELETE FROM exemplaire;
DELETE FROM livre_auteur;
DELETE FROM livre;
DELETE FROM auteur;
DELETE FROM editeur;
DELETE FROM categorie;
DELETE FROM utilisateur;

-- utilisateur
INSERT INTO `utilisateur` (`id_utilisateur`, `nom`, `prenom`, `email`, `mot_de_passe_hash`, `role`, `pic_profile`, `telephone`, `date_inscription`, `actif`, `doit_changer_mot_de_passe`) VALUES (12,'Admin','Super','root@exlibris.ma','$2b$12$XgIm538CPJbBgJd7R8Cwc.zmoBSKiFalGQ4jqL6NPmIskuwFNTwze','super_admin',NULL,NULL,'2026-12-16',1,0);
INSERT INTO `utilisateur` (`id_utilisateur`, `nom`, `prenom`, `email`, `mot_de_passe_hash`, `role`, `pic_profile`, `telephone`, `date_inscription`, `actif`, `doit_changer_mot_de_passe`) VALUES (13,'Benali','Youssef','admin@exlibris.ma','$2b$12$pmlWetIBamkhj9cGZLycPe2qt377HJOGiFTDR4fOcmdZRAO1xHL86','admin',NULL,'+212 6 61 23 45 67','2026-12-16',1,0);
INSERT INTO `utilisateur` (`id_utilisateur`, `nom`, `prenom`, `email`, `mot_de_passe_hash`, `role`, `pic_profile`, `telephone`, `date_inscription`, `actif`, `doit_changer_mot_de_passe`) VALUES (14,'Martin','Claire','claire.martin@exlibris.ma','$2b$12$BmrHwRYUod9wggSKxZZt2uySZAErz5XfqNp4ppr7sEGHY4IbRYGWC','admin',NULL,'+212 6 62 34 56 78','2026-12-16',1,0);
INSERT INTO `utilisateur` (`id_utilisateur`, `nom`, `prenom`, `email`, `mot_de_passe_hash`, `role`, `pic_profile`, `telephone`, `date_inscription`, `actif`, `doit_changer_mot_de_passe`) VALUES (15,'El Amrani','Salma','adherent@exlibris.ma','$2b$12$AWxAtVg2owtpzWxSS8sefOzPX6IphcYO3a.0mNmzn5.mdGrphMd/K','adherent',NULL,'+212 6 70 11 22 33','2026-12-16',1,0);
INSERT INTO `utilisateur` (`id_utilisateur`, `nom`, `prenom`, `email`, `mot_de_passe_hash`, `role`, `pic_profile`, `telephone`, `date_inscription`, `actif`, `doit_changer_mot_de_passe`) VALUES (16,'Dubois','Thomas','thomas.dubois@mail.com','$2b$12$8kGCzx8YH0mxyQdaTuFyROPCni8Iy.1zoahLNw57TibTqVEEJjQrS','adherent',NULL,'+33 6 12 34 56 78','2026-12-16',1,0);
INSERT INTO `utilisateur` (`id_utilisateur`, `nom`, `prenom`, `email`, `mot_de_passe_hash`, `role`, `pic_profile`, `telephone`, `date_inscription`, `actif`, `doit_changer_mot_de_passe`) VALUES (17,'Ouazzani','Karim','karim.ouazzani@mail.ma','$2b$12$YhoE0IJ5ex9cLr2cxsKSau4DpGmljw6lyPPSY5LK5QLU5q0CMhJRq','adherent',NULL,'+212 6 55 44 33 22','2026-12-16',1,0);
INSERT INTO `utilisateur` (`id_utilisateur`, `nom`, `prenom`, `email`, `mot_de_passe_hash`, `role`, `pic_profile`, `telephone`, `date_inscription`, `actif`, `doit_changer_mot_de_passe`) VALUES (18,'Bennani','Nadia','nadia.bennani@mail.ma','$2b$12$YDwanK1dnH.cAPaHgtscyOonvd3VgVgG1WoXsKPgbZcGwnGUiWfXS','adherent',NULL,NULL,'2026-12-16',1,0);
INSERT INTO `utilisateur` (`id_utilisateur`, `nom`, `prenom`, `email`, `mot_de_passe_hash`, `role`, `pic_profile`, `telephone`, `date_inscription`, `actif`, `doit_changer_mot_de_passe`) VALUES (19,'Lefèvre','Inès','ines.lefevre@mail.com','$2b$12$sgM9LFWRe6rBRGrdNtOpbujL6q8EDUjggjnTyReY2kzDVytUgtdAe','adherent',NULL,'+33 7 98 76 54 32','2026-12-16',1,0);
INSERT INTO `utilisateur` (`id_utilisateur`, `nom`, `prenom`, `email`, `mot_de_passe_hash`, `role`, `pic_profile`, `telephone`, `date_inscription`, `actif`, `doit_changer_mot_de_passe`) VALUES (20,'Tazi','Omar','omar.tazi@mail.ma','$2b$12$BBPJ0ct8TRLHKwtvQ515iejBanoSDvvGaX9XSLY2AIQwsgg6b2a32','adherent',NULL,'+212 6 01 02 03 04','2026-12-16',1,0);
INSERT INTO `utilisateur` (`id_utilisateur`, `nom`, `prenom`, `email`, `mot_de_passe_hash`, `role`, `pic_profile`, `telephone`, `date_inscription`, `actif`, `doit_changer_mot_de_passe`) VALUES (21,'Haddad','Yasmine','yasmine.haddad@mail.ma','$2b$12$Bbwz/IFJMRGyXaP7R8mDUu81hGKylz001fHUXwKwayzhdrhIRevJK','adherent',NULL,'+212 7 10 20 30 40','2026-12-16',1,0);
INSERT INTO `utilisateur` (`id_utilisateur`, `nom`, `prenom`, `email`, `mot_de_passe_hash`, `role`, `pic_profile`, `telephone`, `date_inscription`, `actif`, `doit_changer_mot_de_passe`) VALUES (22,'Moreau','Lucas','lucas.moreau@mail.com','$2b$12$lZ519rev2P6ip3m/uSVTzOrIt86/2fbPfcsdEDa7Lyhc.mh2Ce0ZC','adherent',NULL,NULL,'2026-12-16',0,0);

-- categorie
INSERT INTO `categorie` (`id_categorie`, `nom`) VALUES (9,'Histoire');
INSERT INTO `categorie` (`id_categorie`, `nom`) VALUES (10,'Informatique');
INSERT INTO `categorie` (`id_categorie`, `nom`) VALUES (12,'Jeunesse');
INSERT INTO `categorie` (`id_categorie`, `nom`) VALUES (11,'Philosophie');
INSERT INTO `categorie` (`id_categorie`, `nom`) VALUES (7,'Roman');
INSERT INTO `categorie` (`id_categorie`, `nom`) VALUES (8,'Science');

-- editeur
INSERT INTO `editeur` (`id_editeur`, `nom`, `pays`) VALUES (7,'Gallimard','France');
INSERT INTO `editeur` (`id_editeur`, `nom`, `pays`) VALUES (8,'Éditions du Seuil','France');
INSERT INTO `editeur` (`id_editeur`, `nom`, `pays`) VALUES (9,'Albin Michel','France');
INSERT INTO `editeur` (`id_editeur`, `nom`, `pays`) VALUES (10,'Flammarion','France');
INSERT INTO `editeur` (`id_editeur`, `nom`, `pays`) VALUES (11,'Éditions Le Fennec','Maroc');
INSERT INTO `editeur` (`id_editeur`, `nom`, `pays`) VALUES (12,'Pearson','Royaume-Uni');

-- auteur
INSERT INTO `auteur` (`id_auteur`, `nom`, `prenom`, `nationalite`) VALUES (13,'Hugo','Victor','Française');
INSERT INTO `auteur` (`id_auteur`, `nom`, `prenom`, `nationalite`) VALUES (14,'Camus','Albert','Française');
INSERT INTO `auteur` (`id_auteur`, `nom`, `prenom`, `nationalite`) VALUES (15,'de Saint-Exupéry','Antoine','Française');
INSERT INTO `auteur` (`id_auteur`, `nom`, `prenom`, `nationalite`) VALUES (16,'Ben Jelloun','Tahar','Marocaine');
INSERT INTO `auteur` (`id_auteur`, `nom`, `prenom`, `nationalite`) VALUES (17,'Chraïbi','Driss','Marocaine');
INSERT INTO `auteur` (`id_auteur`, `nom`, `prenom`, `nationalite`) VALUES (18,'Slimani','Leïla','Franco-marocaine');
INSERT INTO `auteur` (`id_auteur`, `nom`, `prenom`, `nationalite`) VALUES (19,'Mernissi','Fatima','Marocaine');
INSERT INTO `auteur` (`id_auteur`, `nom`, `prenom`, `nationalite`) VALUES (20,'Harari','Yuval Noah','Israélienne');
INSERT INTO `auteur` (`id_auteur`, `nom`, `prenom`, `nationalite`) VALUES (21,'Hawking','Stephen','Britannique');
INSERT INTO `auteur` (`id_auteur`, `nom`, `prenom`, `nationalite`) VALUES (22,'Martin','Robert C.','Américaine');
INSERT INTO `auteur` (`id_auteur`, `nom`, `prenom`, `nationalite`) VALUES (23,'Hunt','Andrew','Américaine');
INSERT INTO `auteur` (`id_auteur`, `nom`, `prenom`, `nationalite`) VALUES (24,'Thomas','David','Britannique');

-- livre
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (32,'9782089193132','Les Misérables','La rédemption de Jean Valjean, ancien forçat, dans la France du XIXe siècle.',3,1862,120.00,8,7,7);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (33,'9782078386279','Notre-Dame de Paris','Quasimodo, Esmeralda et Frollo dans le Paris médiéval, à l’ombre de la cathédrale.',2,1831,95.00,5,7,7);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (34,'9782097579409','Le Dernier Jour d’un condamné','Le journal des dernières heures d’un condamné à mort, plaidoyer contre la peine capitale.',1,1829,NULL,0,NULL,7);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (35,'9782086772545','L’Étranger','Meursault, homme indifférent au monde, commet un meurtre sur une plage d’Alger.',4,1942,70.00,12,7,7);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (36,'9782075965682','La Peste','Une épidémie frappe Oran : chronique de la solidarité face à l’absurde.',3,1947,85.00,6,7,7);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (37,'9782095158811','Le Mythe de Sisyphe','Essai sur l’absurde : « il faut imaginer Sisyphe heureux ».',2,1942,75.00,4,7,11);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (38,'9782084351957','L’Homme révolté','Réflexion sur la révolte, de la métaphysique à l’histoire.',1,1951,NULL,0,7,11);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (39,'9782073545091','Le Petit Prince','Un aviateur échoué dans le désert rencontre un petit prince venu d’une autre planète.',4,1943,60.00,15,7,12);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (40,'9782092738221','Vol de nuit','Les pilotes de l’Aéropostale affrontent la nuit au-dessus de l’Amérique du Sud.',1,1931,NULL,0,7,7);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (41,'9782081931367','Terre des hommes','Récits et méditations d’un aviateur sur l’amitié, le devoir et le sens de la vie.',1,1939,65.00,3,7,11);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (42,'9782071124502','L’Enfant de sable','Ahmed, huitième fille élevée comme un garçon dans le Maroc traditionnel.',3,1985,80.00,7,8,7);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (43,'9782090317633','La Nuit sacrée','Suite de L’Enfant de sable, prix Goncourt 1987.',2,1987,80.00,4,8,7);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (44,'9782079510772','Le Racisme expliqué à ma fille','Un dialogue entre un père et sa fille pour comprendre et combattre le racisme.',2,1998,50.00,10,8,12);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (45,'9782098703902','L’Islam expliqué aux enfants','Une présentation claire et accessible de l’islam et de sa civilisation.',1,2002,50.00,6,8,12);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (46,'9782087897049','Le Passé simple','La révolte d’un jeune Marocain contre l’autorité paternelle, roman fondateur.',2,1954,65.00,5,11,7);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (47,'9782077090184','La Civilisation, ma Mère !…','L’émancipation joyeuse d’une mère marocaine découvrant le monde moderne.',1,1972,NULL,0,NULL,7);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (48,'9782096283314','Chanson douce','Une nounou parfaite, un drame annoncé. Prix Goncourt 2016.',3,2016,90.00,9,7,7);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (49,'9782085476451','Le Pays des autres','Mathilde, Alsacienne, suit son mari marocain à Meknès après la guerre.',2,2020,110.00,6,7,7);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (50,'9782074669598','Dans le jardin de l’ogre','Le portrait d’une femme dévorée par une addiction secrète.',1,2014,NULL,0,7,7);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (51,'9782093862727','Le Harem politique','Le Prophète et les femmes : une relecture des sources de l’islam.',2,1987,85.00,3,9,9);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (52,'9782083055863','Rêves de femmes','Une enfance dans un harem de Fès, entre tradition et désir de liberté.',2,1996,80.00,4,11,9);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (53,'9782072249006','Sapiens : une brève histoire de l’humanité','De l’apparition d’Homo sapiens à la révolution scientifique.',4,2015,150.00,10,9,9);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (54,'9782091442136','Homo Deus : une brève histoire de l’avenir','Quels défis attendent l’humanité au XXIe siècle ?',2,2017,150.00,5,9,11);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (55,'9782080635273','Une brève histoire du temps','Du Big Bang aux trous noirs, la cosmologie expliquée à tous.',2,1988,95.00,6,10,8);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (56,'9782099828406','Y a-t-il un grand architecte dans l’Univers ?','La physique moderne face à la question de l’origine de l’Univers.',1,2010,110.00,0,10,8);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (57,'9782089021541','Brèves réponses aux grandes questions','Le dernier livre de Stephen Hawking : Dieu, l’IA, le futur de l’humanité.',1,2018,120.00,4,10,8);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (58,'9782078214688','Coder proprement','Les principes et bonnes pratiques pour écrire un code lisible et maintenable.',3,2008,380.00,5,12,10);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (59,'9782097407818','Architecture logicielle propre','Les règles universelles de l’architecture logicielle.',1,2017,420.00,3,12,10);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (60,'9782086600954','The Pragmatic Programmer','De compagnon à maître : conseils intemporels pour les développeurs.',2,1999,450.00,2,12,10);
INSERT INTO `livre` (`id_livre`, `isbn`, `titre`, `description`, `quantite_totale`, `annee_publication`, `prix_vente`, `stock_vente`, `id_editeur`, `id_categorie`) VALUES (61,'9782075794091','Programming Ruby','Le guide de référence du langage Ruby, surnommé « le Pickaxe ».',1,2004,NULL,0,NULL,10);

-- livre_auteur
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (32,13);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (33,13);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (34,13);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (35,14);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (36,14);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (37,14);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (38,14);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (39,15);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (40,15);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (41,15);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (42,16);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (43,16);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (44,16);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (45,16);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (46,17);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (47,17);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (48,18);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (49,18);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (50,18);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (51,19);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (52,19);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (53,20);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (54,20);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (55,21);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (56,21);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (57,21);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (58,22);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (59,22);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (60,23);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (61,23);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (60,24);
INSERT INTO `livre_auteur` (`id_livre`, `id_auteur`) VALUES (61,24);

-- exemplaire
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (61,'BIB-001-01','bon','emprunte',32);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (62,'BIB-001-02','bon','disponible',32);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (63,'BIB-001-03','use','disponible',32);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (64,'BIB-002-01','bon','disponible',33);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (65,'BIB-002-02','use','disponible',33);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (66,'BIB-003-01','use','emprunte',34);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (67,'BIB-004-01','bon','emprunte',35);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (68,'BIB-004-02','abime','disponible',35);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (69,'BIB-004-03','neuf','disponible',35);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (70,'BIB-004-04','bon','reserve',35);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (71,'BIB-005-01','abime','emprunte',36);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (72,'BIB-005-02','neuf','disponible',36);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (73,'BIB-005-03','bon','perdu',36);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (74,'BIB-006-01','neuf','disponible',37);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (75,'BIB-006-02','bon','disponible',37);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (76,'BIB-007-01','bon','disponible',38);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (77,'BIB-008-01','bon','emprunte',39);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (78,'BIB-008-02','use','emprunte',39);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (79,'BIB-008-03','bon','disponible',39);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (80,'BIB-008-04','abime','reserve',39);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (81,'BIB-009-01','use','disponible',40);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (82,'BIB-010-01','bon','disponible',41);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (83,'BIB-011-01','abime','emprunte',42);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (84,'BIB-011-02','neuf','disponible',42);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (85,'BIB-011-03','bon','disponible',42);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (86,'BIB-012-01','neuf','emprunte',43);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (87,'BIB-012-02','bon','disponible',43);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (88,'BIB-013-01','bon','disponible',44);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (89,'BIB-013-02','bon','disponible',44);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (90,'BIB-014-01','bon','disponible',45);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (91,'BIB-015-01','use','disponible',46);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (92,'BIB-015-02','bon','disponible',46);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (93,'BIB-016-01','bon','disponible',47);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (94,'BIB-017-01','neuf','emprunte',48);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (95,'BIB-017-02','neuf','disponible',48);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (96,'BIB-017-03','bon','disponible',48);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (97,'BIB-018-01','neuf','disponible',49);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (98,'BIB-018-02','bon','disponible',49);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (99,'BIB-019-01','bon','disponible',50);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (100,'BIB-020-01','bon','disponible',51);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (101,'BIB-020-02','use','disponible',51);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (102,'BIB-021-01','use','disponible',52);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (103,'BIB-021-02','bon','disponible',52);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (104,'BIB-022-01','neuf','emprunte',53);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (105,'BIB-022-02','abime','disponible',53);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (106,'BIB-022-03','neuf','disponible',53);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (107,'BIB-022-04','bon','perdu',53);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (108,'BIB-023-01','neuf','disponible',54);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (109,'BIB-023-02','neuf','disponible',54);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (110,'BIB-024-01','neuf','emprunte',55);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (111,'BIB-024-02','bon','disponible',55);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (112,'BIB-025-01','bon','disponible',56);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (113,'BIB-026-01','neuf','disponible',57);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (114,'BIB-027-01','use','emprunte',58);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (115,'BIB-027-02','bon','disponible',58);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (116,'BIB-027-03','abime','disponible',58);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (117,'BIB-028-01','neuf','disponible',59);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (118,'BIB-029-01','abime','emprunte',60);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (119,'BIB-029-02','neuf','disponible',60);
INSERT INTO `exemplaire` (`id_exemplaire`, `code_barre`, `etat`, `statut`, `id_livre`) VALUES (120,'BIB-030-01','neuf','disponible',61);

-- emprunt
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (26,22,84,'2026-04-30','2026-05-28','2026-06-09');
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (27,15,68,'2026-05-30','2026-06-27','2026-06-14');
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (28,16,105,'2026-06-29','2026-07-27','2026-07-19');
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (29,15,88,'2026-07-19','2026-08-16','2026-08-28');
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (30,16,79,'2026-08-18','2026-09-15','2026-09-27');
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (31,17,69,'2026-09-07','2026-10-05','2026-10-02');
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (32,15,95,'2026-09-17','2026-10-15','2026-10-07');
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (33,18,115,'2026-10-02','2026-10-30','2026-10-17');
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (34,19,106,'2026-10-17','2026-11-14','2026-11-21');
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (35,20,72,'2026-10-22','2026-11-19','2026-11-16');
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (36,21,62,'2026-11-01','2026-11-29','2026-11-26');
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (37,19,100,'2026-11-16','2026-12-14','2026-12-06');
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (38,18,118,'2026-10-17','2026-11-14',NULL);
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (39,16,110,'2026-11-01','2026-11-29',NULL);
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (40,20,78,'2026-11-06','2026-12-04',NULL);
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (41,15,86,'2026-11-11','2026-12-09',NULL);
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (42,17,66,'2026-11-15','2026-12-13',NULL);
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (43,21,71,'2026-11-19','2026-12-17',NULL);
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (44,18,94,'2026-11-20','2026-12-18',NULL);
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (45,16,67,'2026-11-26','2026-12-24',NULL);
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (46,20,83,'2026-12-01','2026-12-29',NULL);
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (47,15,77,'2026-12-04','2027-01-01',NULL);
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (48,19,114,'2026-12-08','2027-01-05',NULL);
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (49,15,61,'2026-12-11','2027-01-08',NULL);
INSERT INTO `emprunt` (`id_emprunt`, `id_utilisateur`, `id_exemplaire`, `date_emprunt`, `date_retour_prevue`, `date_retour_effective`) VALUES (50,17,104,'2026-12-13','2027-01-10',NULL);

-- amende
INSERT INTO `amende` (`id_amende`, `id_emprunt`, `montant`, `payee`) VALUES (5,29,60.00,1);
INSERT INTO `amende` (`id_amende`, `id_emprunt`, `montant`, `payee`) VALUES (6,30,60.00,0);
INSERT INTO `amende` (`id_amende`, `id_emprunt`, `montant`, `payee`) VALUES (7,34,35.00,0);
INSERT INTO `amende` (`id_amende`, `id_emprunt`, `montant`, `payee`) VALUES (8,26,60.00,1);

-- reservation
INSERT INTO `reservation` (`id_reservation`, `id_utilisateur`, `id_livre`, `date_reservation`, `statut`) VALUES (8,17,39,'2026-12-16 18:44:46','prete');
INSERT INTO `reservation` (`id_reservation`, `id_utilisateur`, `id_livre`, `date_reservation`, `statut`) VALUES (9,21,35,'2026-12-16 18:44:50','prete');
INSERT INTO `reservation` (`id_reservation`, `id_utilisateur`, `id_livre`, `date_reservation`, `statut`) VALUES (10,15,34,'2026-12-16 18:44:54','en_attente');
INSERT INTO `reservation` (`id_reservation`, `id_utilisateur`, `id_livre`, `date_reservation`, `statut`) VALUES (11,19,60,'2026-12-16 18:44:56','en_attente');
INSERT INTO `reservation` (`id_reservation`, `id_utilisateur`, `id_livre`, `date_reservation`, `statut`) VALUES (12,18,40,'2026-12-16 18:44:59','en_attente');
INSERT INTO `reservation` (`id_reservation`, `id_utilisateur`, `id_livre`, `date_reservation`, `statut`) VALUES (13,16,48,'2026-12-16 18:45:01','honoree');
INSERT INTO `reservation` (`id_reservation`, `id_utilisateur`, `id_livre`, `date_reservation`, `statut`) VALUES (14,20,53,'2026-12-16 18:45:05','annulee');

-- panier
INSERT INTO `panier` (`id_panier`, `id_utilisateur`, `statut`, `date_creation`) VALUES (2,15,'actif','2026-12-16 18:45:34');

-- ligne_panier
INSERT INTO `ligne_panier` (`id_ligne_panier`, `id_panier`, `id_livre`, `type_action`, `quantite`) VALUES (4,2,49,'achat',1);
INSERT INTO `ligne_panier` (`id_ligne_panier`, `id_panier`, `id_livre`, `type_action`, `quantite`) VALUES (5,2,57,'achat',2);
INSERT INTO `ligne_panier` (`id_ligne_panier`, `id_panier`, `id_livre`, `type_action`, `quantite`) VALUES (6,2,54,'reservation',1);

-- commande
INSERT INTO `commande` (`id_commande`, `id_utilisateur`, `date_commande`, `statut`, `montant_total`) VALUES (6,15,'2026-12-16 18:45:09','livree',210.00);
INSERT INTO `commande` (`id_commande`, `id_utilisateur`, `date_commande`, `statut`, `montant_total`) VALUES (7,16,'2026-12-16 18:45:17','expediee',150.00);
INSERT INTO `commande` (`id_commande`, `id_utilisateur`, `date_commande`, `statut`, `montant_total`) VALUES (8,17,'2026-12-16 18:45:24','payee',830.00);
INSERT INTO `commande` (`id_commande`, `id_utilisateur`, `date_commande`, `statut`, `montant_total`) VALUES (9,18,'2026-12-16 18:45:28','en_attente',70.00);
INSERT INTO `commande` (`id_commande`, `id_utilisateur`, `date_commande`, `statut`, `montant_total`) VALUES (10,19,'2026-12-16 18:45:30','annulee',160.00);

-- ligne_commande
INSERT INTO `ligne_commande` (`id_ligne_commande`, `id_commande`, `id_livre`, `quantite`, `prix_unitaire`) VALUES (8,6,48,1,90.00);
INSERT INTO `ligne_commande` (`id_ligne_commande`, `id_commande`, `id_livre`, `quantite`, `prix_unitaire`) VALUES (9,6,39,2,60.00);
INSERT INTO `ligne_commande` (`id_ligne_commande`, `id_commande`, `id_livre`, `quantite`, `prix_unitaire`) VALUES (10,7,53,1,150.00);
INSERT INTO `ligne_commande` (`id_ligne_commande`, `id_commande`, `id_livre`, `quantite`, `prix_unitaire`) VALUES (11,8,58,1,380.00);
INSERT INTO `ligne_commande` (`id_ligne_commande`, `id_commande`, `id_livre`, `quantite`, `prix_unitaire`) VALUES (12,8,60,1,450.00);
INSERT INTO `ligne_commande` (`id_ligne_commande`, `id_commande`, `id_livre`, `quantite`, `prix_unitaire`) VALUES (13,9,35,1,70.00);
INSERT INTO `ligne_commande` (`id_ligne_commande`, `id_commande`, `id_livre`, `quantite`, `prix_unitaire`) VALUES (14,10,42,2,80.00);

-- favori

COMMIT;
SET FOREIGN_KEY_CHECKS = 1;
