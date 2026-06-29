---
title: "Politique de sécurité de l'information"
description: "Politique de sécurité de l'information d'OLS."
last_updated: '2026-05-29'
audience: 'operator'
status: 'draft'
agdr_refs: ['AgDR-0131']
---

> **BROUILLON** — Document en cours de redaction. Contient des placeholders `[A REMPLIR]` a completer avant publication.

# Politique de securite de l'information

**Organisation** : [A REMPLIR — raison sociale]
**Responsable securite (RSSI)** : [A REMPLIR — nom, contact]
**Representant legal** : [A REMPLIR — nom, fonction]
**Date de creation** : 2026-03-27
**Derniere mise a jour** : 2026-03-27
**Version** : 1.0
**Prochaine revue** : [A REMPLIR — date, recommande : annuelle]

---

## 1. Objet

La presente politique definit les objectifs, principes et regles de securite de l'information applicables a la plateforme Odin La Science (OLS) et a l'ensemble de ses composants. Elle constitue le document fondateur du Systeme de Management de la Securite de l'Information (SMSI) en vue d'une conformite ISO 27001.

---

## 2. Perimetre

La politique couvre :

- **Application OLS** : backend NestJS (TypeScript), frontend React (TypeScript, Vite), API REST. Versions exactes : voir `apps/api/README.md` et `apps/web/README.md`.
- **Donnees utilisateurs** : comptes, sessions, contacts, notes, annotations, historique, notifications, organisations.
- **Infrastructure** : serveurs de production, conteneurs Docker, bases de donnees PostgreSQL, cache Redis, stockage objet SeaweedFS.
- **Services tiers** : Google OAuth, CAS Universite de Lille, Infomaniak SMTP.
- **Equipes** : toute personne ayant acces au code source, aux serveurs ou aux donnees de production.

---

## 3. Objectifs de securite

La politique vise a garantir les trois piliers de la securite de l'information :

| Pilier              | Objectif                                                          | Mesures cles                                                                                                                                               |
| ------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Confidentialite** | Seules les personnes autorisees accedent aux donnees.             | RBAC, JWT, chiffrement HTTPS, hashage des mots de passe (argon2id), hashage des tokens (SHA-256).                                                          |
| **Integrite**       | Les donnees ne sont pas alterees de maniere non autorisee.        | Validation des entrees, sanitization HTML via regex strip cote backend (migration vers `sanitize-html` npm prevue), protection XSS/injection, audit trail. |
| **Disponibilite**   | Le service reste accessible selon les niveaux de service definis. | Infrastructure Docker, monitoring, sauvegardes, rate limiting.                                                                                             |

---

## 4. Principes directeurs

### 4.1 Moindre privilege

Chaque utilisateur, processus ou composant ne dispose que des droits strictement necessaires a l'execution de sa fonction. Le systeme RBAC d'OLS attribue des roles granulaires (utilisateur, moderateur, administrateur) avec des permissions distinctes.

### 4.2 Defense en profondeur

La securite repose sur plusieurs couches independantes et complementaires :

- Couche reseau : HTTPS/TLS, headers HTTP securises (HSTS, CSP, X-Frame-Options, X-Content-Type-Options).
- Couche applicative : validation des entrees, sanitization, protection CSRF.
- Couche authentification : JWT (access token 15 min, refresh token 7 jours), limitation a 3 sessions simultanees, rate limiting (5 req/min sur les endpoints d'authentification).
- Couche donnees : hashage argon2id des mots de passe, hashage SHA-256 des refresh tokens, soft delete, audit trail.

### 4.3 Securite by design

La securite est integree des la conception de chaque fonctionnalite. Toute nouvelle feature fait l'objet d'une analyse des risques avant implementation. Les revues de code incluent une verification des aspects securite.

### 4.4 Transparence et tracabilite

Toute action sensible est journalisee (audit trail). Les utilisateurs sont informes des donnees collectees et de leur utilisation conformement au RGPD.

---

## 5. Classification des donnees

| Niveau             | Definition                                                                                   | Exemples OLS                                                                                                         | Mesures requises                                                                                                      |
| ------------------ | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **Publique**       | Information destinee a etre diffusee sans restriction.                                       | Pages marketing, documentation publique de l'API.                                                                    | Aucune restriction d'acces. Integrite assuree.                                                                        |
| **Interne**        | Information destinee aux membres de l'equipe OLS.                                            | Code source, documentation technique, configurations non sensibles.                                                  | Acces restreint aux membres de l'equipe. Authentification requise.                                                    |
| **Confidentielle** | Information dont la divulgation causerait un prejudice a l'organisation ou aux utilisateurs. | Donnees de comptes utilisateurs (email, nom), notes, annotations, contacts, historique.                              | Chiffrement en transit (HTTPS). Acces par RBAC. Journalisation des acces.                                             |
| **Sensible**       | Information dont la divulgation causerait un prejudice grave.                                | Mots de passe (haches), tokens d'authentification, cles API, secrets d'infrastructure, adresses IP des utilisateurs. | Chiffrement en transit et hashage au repos. Acces strictement limite. Rotation des secrets. Journalisation renforcee. |

---

## 6. Gestion des acces

### 6.1 Authentification

- **Methodes supportees** : authentification locale (email/mot de passe), Google OAuth 2.0, CAS Universite de Lille.
- **Mecanisme** : JWT stateless. Access token (15 min) et refresh token (7 jours) transmis via cookies httpOnly (Secure, SameSite=Lax).
- **Stockage des tokens** : les refresh tokens sont haches en SHA-256 cote serveur. Aucun token n'est stocke en clair. Tokens transmis via cookies httpOnly, inaccessibles au JavaScript (protection XSS).
- **Sessions** : maximum 3 sessions simultanees par utilisateur. Au-dela, la session la plus ancienne est revoquee.

### 6.2 Controle d'acces (RBAC)

Le systeme de roles et permissions est gere par le backend. Chaque endpoint API verifie les autorisations de l'utilisateur avant de traiter la requete. Les roles sont attribues par les administrateurs.

### 6.3 Rate limiting

- Endpoints d'authentification (login, register, refresh) : 5 requetes par minute par adresse IP.
- Ce mecanisme protege contre les attaques par force brute.

---

## 7. Politique de mots de passe

| Critere           | Exigence                                                                                      |
| ----------------- | --------------------------------------------------------------------------------------------- |
| Longueur minimale | 8 caracteres                                                                                  |
| Hashage           | argon2id (algorithme resistant aux attaques GPU, implemente via la bibliotheque `argon2` npm) |
| Stockage en clair | Interdit                                                                                      |
| Transmission      | Uniquement via HTTPS                                                                          |
| Renouvellement    | [A DEFINIR — recommande : tous les 12 mois ou sur compromission]                              |
| Historique        | [A DEFINIR — recommande : interdiction des 5 derniers mots de passe]                          |

---

## 8. Securite de l'infrastructure

### 8.1 Environnement de production

- Deploiement containerise via Docker.
- Communication chiffree (HTTPS/TLS) entre le client et le serveur.
- Base de donnees PostgreSQL : acces restreint au backend, pas d'exposition directe.
- Cache Redis : acces restreint au backend, utilise pour les donnees temporaires et le rate limiting.
- Stockage SeaweedFS : acces restreint au backend, utilise pour les fichiers uploades.

### 8.2 Headers HTTP de securite

| Header                           | Valeur                           | Objectif                   |
| -------------------------------- | -------------------------------- | -------------------------- |
| Strict-Transport-Security (HSTS) | max-age eleve, includeSubDomains | Forcer HTTPS               |
| Content-Security-Policy (CSP)    | Politique restrictive            | Prevenir XSS et injections |
| X-Frame-Options                  | DENY                             | Prevenir le clickjacking   |
| X-Content-Type-Options           | nosniff                          | Prevenir le MIME sniffing  |

---

## 9. Roles et responsabilites

| Role                              | Responsabilite                                                                                         |
| --------------------------------- | ------------------------------------------------------------------------------------------------------ |
| **Direction** [A REMPLIR]         | Approuve la politique de securite. Alloue les ressources necessaires.                                  |
| **RSSI** [A REMPLIR]              | Definit et met en oeuvre la politique de securite. Pilote le SMSI. Gere les incidents.                 |
| **DPO** [A REMPLIR]               | Veille a la conformite RGPD. Conseille sur la protection des donnees. Point de contact CNIL.           |
| **Equipe de developpement**       | Applique les regles de securite dans le code. Effectue les revues de code. Corrige les vulnerabilites. |
| **Administrateurs systeme**       | Maintient l'infrastructure. Applique les mises a jour de securite. Gere les sauvegardes.               |
| **Utilisateurs de la plateforme** | Respectent les CGU. Protegent leurs identifiants. Signalent les anomalies.                             |

---

## 10. Gestion des incidents

La procedure de gestion des incidents de securite est detaillee dans le document `conformite/securite/gestion-incidents.md`. En resume :

- Tout incident de securite doit etre signale immediatement au RSSI.
- Les incidents sont classes par severite (critique, majeur, mineur).
- En cas de violation de donnees personnelles, notification a la CNIL sous 72 heures (RGPD Art. 33).
- Un post-mortem est realise apres chaque incident significatif.

---

## 11. Gestion des risques

L'analyse des risques est documentee dans `conformite/securite/matrice-risques.md`. Elle est revue au minimum une fois par an ou apres tout incident significatif ou changement majeur de l'architecture.

---

## 12. Conformite reglementaire

| Reglementation                   | Application                                                                                                                                             |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RGPD** (Reglement UE 2016/679) | Protection des donnees personnelles des utilisateurs. Voir `conformite/rgpd/politique-confidentialite.md` et `conformite/rgpd/registre-traitements.md`. |
| **ISO 27001**                    | Cadre de reference pour le SMSI. La presente politique en est le document fondateur.                                                                    |

---

## 13. Revue et mise a jour

- **Frequence de revue** : annuelle au minimum, ou declenchee par un incident majeur, un changement significatif de l'architecture, ou une evolution reglementaire.
- **Responsable de la revue** : RSSI [A REMPLIR].
- **Approbation** : Direction [A REMPLIR].
- **Diffusion** : chaque membre de l'equipe est informe des mises a jour et doit en accuser reception.

---

## Historique des modifications

| Date       | Version | Auteur      | Description                    |
| ---------- | ------- | ----------- | ------------------------------ |
| 2026-03-27 | 1.0     | [A REMPLIR] | Creation initiale du document. |
