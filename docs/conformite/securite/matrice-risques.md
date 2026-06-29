---
title: 'Matrice des risques de sécurité'
description: "Matrice des risques de sécurité de l'information."
last_updated: '2026-05-29'
audience: 'operator'
status: 'draft'
agdr_refs: ['AgDR-0131']
---

> **BROUILLON** — Document en cours de redaction. Contient des placeholders `[A REMPLIR]` a completer avant publication.

# Matrice des risques de securite

**Organisation** : [A REMPLIR — raison sociale]
**Date de creation** : 2026-03-27
**Derniere mise a jour** : 2026-03-27
**Version** : 1.0
**Prochaine revue** : [A REMPLIR — recommande : semestrielle]

---

## 1. Methodologie

### Echelle de probabilite

| Score | Niveau      | Description                                                       |
| ----- | ----------- | ----------------------------------------------------------------- |
| 1     | Tres faible | Evenement exceptionnel, quasi improbable dans le contexte actuel. |
| 2     | Faible      | Evenement peu probable, survient rarement dans le secteur.        |
| 3     | Moyen       | Evenement possible, deja observe dans des contextes similaires.   |
| 4     | Eleve       | Evenement probable, survient regulierement dans le secteur.       |
| 5     | Tres eleve  | Evenement quasi certain, tentatives frequentes et automatisees.   |

### Echelle d'impact

| Score | Niveau      | Description                                                                      |
| ----- | ----------- | -------------------------------------------------------------------------------- |
| 1     | Negligeable | Aucune consequence significative sur le service ou les utilisateurs.             |
| 2     | Mineur      | Degradation limitee du service, pas de fuite de donnees personnelles.            |
| 3     | Modere      | Interruption temporaire du service ou fuite de donnees non sensibles.            |
| 4     | Majeur      | Fuite de donnees personnelles, interruption prolongee, atteinte a la reputation. |
| 5     | Critique    | Fuite massive de donnees sensibles, compromission totale, consequences legales.  |

### Calcul du score de risque

**Score = Probabilite x Impact**

| Score | Niveau de risque | Action requise                     |
| ----- | ---------------- | ---------------------------------- |
| 1-4   | Faible (vert)    | Accepter le risque. Surveiller.    |
| 5-9   | Modere (jaune)   | Mesures de reduction a planifier.  |
| 10-15 | Eleve (orange)   | Mesures de reduction prioritaires. |
| 16-25 | Critique (rouge) | Mesures immediates obligatoires.   |

---

## 2. Matrice des risques

| #   | Risque                                                                                                                                                                      | Prob. | Impact | Score  | Mesures existantes                                                                                                                                                                                                  | Mesures planifiees                                                                                                                                                                                                                                    |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R01 | **Fuite de donnees personnelles** — Acces non autorise a la base de donnees exposant emails, noms, historique des utilisateurs.                                             | 2     | 5      | **10** | RBAC avec verification par endpoint. Chiffrement HTTPS en transit. PostgreSQL non expose (reseau Docker interne). Soft delete (pas de suppression physique immediate). Audit trail.                                 | Chiffrement au repos de la base de donnees. Monitoring des acces anormaux. Tests de penetration reguliers. Plan de notification CNIL.                                                                                                                 |
| R02 | **Injection SQL / XSS** — Exploitation de failles d'injection pour acceder ou alterer les donnees, ou executer du code dans le navigateur.                                  | 2     | 4      | **8**  | Prisma ORM (requetes parametrees, protection native contre l'injection SQL). Sanitization HTML cote backend. Headers CSP restrictifs. X-Content-Type-Options: nosniff.                                              | Audit de code cible sur les requetes natives. Tests automatises OWASP ZAP dans la CI/CD. Formation securite pour les developpeurs.                                                                                                                    |
| R03 | **Vol de session / token** — Interception ou vol d'un JWT permettant l'usurpation d'identite.                                                                               | 2     | 4      | **8**  | Access token courte duree (15 min). Refresh token hache SHA-256 (jamais stocke en clair). Cookies httpOnly (inaccessibles au JavaScript, protection XSS). Maximum 3 sessions simultanees. HTTPS obligatoire (HSTS). | Binding du refresh token a l'adresse IP / device fingerprint. Detection des anomalies de session (changement d'IP brutal). Revocation globale en cas de compromission.                                                                                |
| R04 | **Brute force authentification** — Tentatives massives de connexion pour deviner les mots de passe.                                                                         | 4     | 3      | **12** | Rate limiting : 5 requetes/minute par IP sur les endpoints d'authentification. Mots de passe haches argon2id (algorithme resistant aux attaques GPU, rendant le cracking couteux).                                  | Ajout d'un CAPTCHA apres N tentatives echouees. Blocage temporaire du compte apres N echecs. Alerting sur les pics de tentatives de connexion. Liste noire d'IP automatique.                                                                          |
| R05 | **Upload de fichier malveillant** — Envoi d'un fichier contenant du code malveillant (virus, webshell) via SeaweedFS.                                                       | 3     | 4      | **12** | Validation du type de fichier cote backend. Stockage dans SeaweedFS (isole du serveur applicatif).                                                                                                                  | Scan antivirus des fichiers uploades. Restriction stricte des types MIME autorises. Limite de taille de fichier. Isolation du stockage avec permissions minimales.                                                                                    |
| R06 | **Indisponibilite du service** — Panne du backend, de la base de donnees ou de l'infrastructure rendant la plateforme inaccessible.                                         | 3     | 3      | **9**  | Deploiement Docker (redemarrage automatique des conteneurs). Rate limiting (protection partielle contre les pics de charge).                                                                                        | Mise en place de sauvegardes automatisees et testees. Monitoring et alerting (uptime, temps de reponse). Procedure de restauration documentee et testee. Redondance de la base de donnees.                                                            |
| R07 | **Compromission des dependances** — Vulnerabilite dans une bibliotheque tierce (NestJS, React, npm) exploitee pour compromettre l'application.                              | 3     | 4      | **12** | Versions recentes des frameworks (voir README.md de chaque repo pour les versions exactes). Renovate (mises a jour automatisees des dependances).                                                                   | Revue reguliere des CVE. Politique de mise a jour des dependances (delai maximum apres publication d'un correctif).                                                                                                                                   |
| R08 | **Acces non autorise aux donnees d'un autre utilisateur** — Un utilisateur accede aux notes, contacts ou donnees d'un autre utilisateur (IDOR, faille de controle d'acces). | 2     | 4      | **8**  | RBAC sur chaque endpoint. Verification de la propriete des ressources (ownership check) dans les services metier.                                                                                                   | Tests automatises de controle d'acces (verifier qu'un utilisateur A ne peut pas acceder aux ressources de B). Revue de code focalisee sur les ownership checks.                                                                                       |
| R09 | **Perte de donnees (backup)** — Perte definitive de donnees suite a une panne materielle, une erreur humaine ou une attaque (ransomware).                                   | 2     | 5      | **10** | Soft delete (les donnees ne sont pas immediatement purgees). Infrastructure Docker (reconstruction rapide de l'environnement).                                                                                      | Sauvegardes automatisees quotidiennes de PostgreSQL et SeaweedFS. Stockage des backups sur un site distant / chiffre. Tests de restauration mensuels. Politique de retention des sauvegardes.                                                         |
| R10 | **Compromission d'un sous-traitant** — Faille de securite chez Google (OAuth), CAS Universite de Lille, ou Infomaniak (SMTP) impactant OLS.                                 | 1     | 4      | **4**  | Utilisation de protocoles standards (OAuth 2.0, CAS). Aucune donnee sensible stockee chez les sous-traitants (seul le flux d'authentification transite). Refresh tokens geres localement.                           | Clause de securite dans les contrats sous-traitants. Monitoring des incidents publies par les fournisseurs. Procedure de basculement en cas de panne d'un fournisseur OAuth (authentification locale en fallback). Revue annuelle des sous-traitants. |

---

## 3. Vue synthetique par niveau de risque

### Risques critiques (16-25)

Aucun risque actuellement en zone critique.

### Risques eleves (10-15)

| #   | Risque                        | Score | Priorite d'action                                |
| --- | ----------------------------- | ----- | ------------------------------------------------ |
| R04 | Brute force authentification  | 12    | CAPTCHA, blocage de compte, alerting.            |
| R05 | Upload de fichier malveillant | 12    | Scan antivirus, restriction MIME.                |
| R07 | Compromission des dependances | 12    | Renovate (AgDR-0110), politique de mise a jour.  |
| R01 | Fuite de donnees personnelles | 10    | Chiffrement au repos, tests de penetration.      |
| R09 | Perte de donnees (backup)     | 10    | Sauvegardes automatisees, tests de restauration. |

### Risques moderes (5-9)

| #   | Risque                     | Score |
| --- | -------------------------- | ----- |
| R06 | Indisponibilite du service | 9     |
| R02 | Injection SQL / XSS        | 8     |
| R03 | Vol de session / token     | 8     |
| R08 | Acces non autorise (IDOR)  | 8     |

### Risques faibles (1-4)

| #   | Risque                           | Score |
| --- | -------------------------------- | ----- |
| R10 | Compromission d'un sous-traitant | 4     |

---

## 4. Plan d'action prioritaire

| Priorite | Action                                                                                          | Risques couverts   | Responsable | Echeance    |
| -------- | ----------------------------------------------------------------------------------------------- | ------------------ | ----------- | ----------- |
| 1        | Mettre en place les sauvegardes automatisees PostgreSQL + SeaweedFS et tester la restauration.  | R09, R06           | [A REMPLIR] | [A REMPLIR] |
| 2        | Renovate (AgDR-0110) integre l'analyse des dependances dans la CI/CD.                           | R07                | [A REMPLIR] | [A REMPLIR] |
| 3        | Implementer un scan antivirus sur les fichiers uploades et restreindre les types MIME.          | R05                | [A REMPLIR] | [A REMPLIR] |
| 4        | Ajouter un CAPTCHA et un blocage temporaire de compte apres echecs d'authentification.          | R04                | [A REMPLIR] | [A REMPLIR] |
| 5        | Evaluer et activer le chiffrement au repos (PostgreSQL, SeaweedFS).                             | R01, R09           | [A REMPLIR] | [A REMPLIR] |
| 6        | Mettre en place le monitoring applicatif et l'alerting (uptime, erreurs, tentatives suspectes). | R01, R04, R06      | [A REMPLIR] | [A REMPLIR] |
| 7        | Planifier un test de penetration externe.                                                       | R01, R02, R03, R08 | [A REMPLIR] | [A REMPLIR] |

---

## Historique des modifications

| Date       | Version | Auteur      | Description                    |
| ---------- | ------- | ----------- | ------------------------------ |
| 2026-03-27 | 1.0     | [A REMPLIR] | Creation initiale du document. |
