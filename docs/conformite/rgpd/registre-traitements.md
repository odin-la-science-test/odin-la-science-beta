---
title: 'Registre des traitements de données personnelles'
description: 'Registre des traitements RGPD (Art. 30).'
last_updated: '2026-05-29'
audience: 'operator'
status: 'draft'
agdr_refs: ['AgDR-0198', 'AgDR-0133']
---

> **BROUILLON** — Document en cours de redaction. Contient des placeholders `[A REMPLIR]` a completer avant publication.

# Registre des traitements de donnees personnelles

**Responsable de traitement** : [A REMPLIR — raison sociale]
**Adresse** : [A REMPLIR]
**Representant legal** : [A REMPLIR — nom, fonction]
**Delegue a la Protection des Donnees (DPO)** : [A REMPLIR — nom, contact]
**Date de creation du registre** : 2026-03-27
**Derniere mise a jour** : 2026-04-24

---

**Plateforme concernee** : Odin La Science (OLS) — plateforme SaaS d'apprentissage en sciences (bacteriologie, mycologie) destinee aux laboratoires et universites.

**Stack technique** : NestJS, PostgreSQL, React, authentification JWT stateless via cookies httpOnly (Secure, SameSite=Lax). Versions exactes : voir `apps/api/README.md` et `apps/web/README.md`.

---

## Traitement 1 — Gestion des comptes utilisateurs

| Champ                                  | Description                                                                                                                                                                                                                                                                                                  |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Nom du traitement**                  | Gestion des comptes utilisateurs                                                                                                                                                                                                                                                                             |
| **Finalite**                           | Creation, authentification et gestion des comptes utilisateurs de la plateforme OLS. Permettre l'acces aux fonctionnalites selon le role attribue.                                                                                                                                                           |
| **Base legale**                        | Execution du contrat (RGPD Art. 6.1.b) — necessaire a la fourniture du service souscrit par l'utilisateur.                                                                                                                                                                                                   |
| **Categories de personnes concernees** | Utilisateurs de la plateforme (etudiants, enseignants, chercheurs, administrateurs).                                                                                                                                                                                                                         |
| **Categories de donnees**              | Email, mot de passe (hache), prenom, nom, role, identifiant d'avatar, fournisseur d'authentification (LOCAL / GOOGLE / CAS), identifiant externe (OAuth), statut de verification de l'email. Si MFA active : statut MFA (boolean), secret TOTP (chiffre AES-256-GCM), codes de recuperation (haches argon2). |
| **Destinataires**                      | Equipe technique OLS (administration). Sous-traitants : Google (OAuth), CAS Universite de Lille (OAuth).                                                                                                                                                                                                     |
| **Duree de conservation**              | Duree de vie du compte. Apres suppression du compte : 30 jours (anonymisation complete).                                                                                                                                                                                                                     |
| **Mesures de securite**                | Mot de passe hache (argon2id). Authentification JWT stateless (access token 15 min, refresh token 7 jours). Limitation a 3 sessions simultanees par utilisateur. MFA optionnel (TOTP, secret chiffre). Communication chiffree (HTTPS/TLS). Controle d'acces par role (RBAC).                                 |

---

## Traitement 2 — Gestion des sessions utilisateurs

| Champ                                  | Description                                                                                                                                                                                                                                                                      |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Nom du traitement**                  | Gestion des sessions utilisateurs                                                                                                                                                                                                                                                |
| **Finalite**                           | Maintenir les sessions authentifiees, detecter les connexions suspectes, permettre a l'utilisateur de gerer ses appareils connectes.                                                                                                                                             |
| **Base legale**                        | Execution du contrat (RGPD Art. 6.1.b) et interet legitime (RGPD Art. 6.1.f) — securisation des comptes et prevention des acces non autorises.                                                                                                                                   |
| **Categories de personnes concernees** | Utilisateurs authentifies de la plateforme.                                                                                                                                                                                                                                      |
| **Categories de donnees**              | Identifiant de session, hash du refresh token (SHA-256), informations sur l'appareil (navigateur et OS parses depuis le User-Agent), adresse IP, date de derniere activite, date de creation, date d'expiration.                                                                 |
| **Destinataires**                      | Equipe technique OLS (administration, monitoring).                                                                                                                                                                                                                               |
| **Duree de conservation**              | 7 jours maximum (expiration du refresh token). Sessions expirees : purgees 7 jours apres expiration.                                                                                                                                                                             |
| **Mesures de securite**                | Refresh token stocke sous forme de hash SHA-256 (jamais en clair). Limitation a 3 sessions simultanees. Expiration automatique (access token 15 min, refresh token 7 jours). Adresse IP et device info accessibles uniquement par l'utilisateur concerne et les administrateurs. |

---

## Traitement 3 — Carnet de contacts

| Champ                                  | Description                                                                                                                |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **Nom du traitement**                  | Gestion du carnet de contacts                                                                                              |
| **Finalite**                           | Permettre aux utilisateurs de gerer un carnet d'adresses professionnel dans le cadre de leurs activites sur la plateforme. |
| **Base legale**                        | Execution du contrat (RGPD Art. 6.1.b) — fonctionnalite mise a disposition dans le cadre du service.                       |
| **Categories de personnes concernees** | Contacts renseignes par les utilisateurs (collegues, collaborateurs, partenaires).                                         |
| **Categories de donnees**              | Prenom, nom, email, telephone, organisation, intitule de poste, notes libres.                                              |
| **Destinataires**                      | Utilisateur proprietaire du contact uniquement. Equipe technique OLS (administration).                                     |
| **Duree de conservation**              | Duree de vie du compte de l'utilisateur proprietaire. Apres suppression du compte : 30 jours (anonymisation complete).     |
| **Mesures de securite**                | Acces restreint au proprietaire du contact. Controle d'acces par role (RBAC). Communication chiffree (HTTPS/TLS).          |

---

## Traitement 4 — Historique des actions

| Champ                                  | Description                                                                                                                                                                                   |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Nom du traitement**                  | Journalisation de l'historique des actions utilisateur                                                                                                                                        |
| **Finalite**                           | Tracabilite des actions effectuees dans les modules d'apprentissage (creation, modification, suppression d'entites). Permettre l'audit et la restitution de l'historique a l'utilisateur.     |
| **Base legale**                        | Interet legitime (RGPD Art. 6.1.f) — tracabilite et integrite des donnees pedagogiques.                                                                                                       |
| **Categories de personnes concernees** | Utilisateurs de la plateforme ayant effectue des actions tracees.                                                                                                                             |
| **Categories de donnees**              | Slug du module, type d'action, identifiant de l'entite concernee, cle de libelle, donnees precedentes (JSON), nouvelles donnees (JSON), identifiant du createur, identifiant du proprietaire. |
| **Destinataires**                      | Utilisateur concerne. Equipe technique OLS (administration, audit).                                                                                                                           |
| **Duree de conservation**              | 12 mois glissants.                                                                                                                                                                            |
| **Mesures de securite**                | Acces restreint au proprietaire et aux administrateurs. Donnees en lecture seule (pas de modification post-creation). Communication chiffree (HTTPS/TLS).                                     |

---

## Traitement 5 — Notifications

| Champ                                  | Description                                                                                                                            |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Nom du traitement**                  | Gestion des notifications                                                                                                              |
| **Finalite**                           | Informer les utilisateurs des evenements pertinents lies a leur activite sur la plateforme (mises a jour, actions requises, messages). |
| **Base legale**                        | Execution du contrat (RGPD Art. 6.1.b) — fonctionnalite necessaire au bon fonctionnement du service.                                   |
| **Categories de personnes concernees** | Utilisateurs de la plateforme (destinataires des notifications).                                                                       |
| **Categories de donnees**              | Type de notification, titre, message, metadonnees, URL d'action, identifiant du destinataire.                                          |
| **Destinataires**                      | Utilisateur destinataire uniquement. Equipe technique OLS (administration).                                                            |
| **Duree de conservation**              | 90 jours.                                                                                                                              |
| **Mesures de securite**                | Acces restreint au destinataire de la notification. Controle d'acces par role (RBAC). Communication chiffree (HTTPS/TLS).              |

---

## Traitement 6 — Annotations

| Champ                                  | Description                                                                                                                                                     |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Nom du traitement**                  | Gestion des annotations                                                                                                                                         |
| **Finalite**                           | Permettre aux utilisateurs d'annoter des entites de la plateforme (notes personnelles, commentaires, marquage par couleur) dans le cadre de leur apprentissage. |
| **Base legale**                        | Execution du contrat (RGPD Art. 6.1.b) — fonctionnalite mise a disposition dans le cadre du service.                                                            |
| **Categories de personnes concernees** | Utilisateurs de la plateforme.                                                                                                                                  |
| **Categories de donnees**              | Type d'entite annotee, identifiant de l'entite, contenu de l'annotation (Markdown), couleur, identifiant du proprietaire.                                       |
| **Destinataires**                      | Utilisateur proprietaire de l'annotation uniquement. Equipe technique OLS (administration).                                                                     |
| **Duree de conservation**              | Duree de vie du compte de l'utilisateur proprietaire. Apres suppression du compte : 30 jours (anonymisation complete).                                          |
| **Mesures de securite**                | Acces restreint au proprietaire de l'annotation. Controle d'acces par role (RBAC). Communication chiffree (HTTPS/TLS).                                          |

---

## Traitement 7 — Gestion des organisations et des membres

| Champ                                  | Description                                                                                                                       |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **Nom du traitement**                  | Gestion des organisations et de leurs membres                                                                                     |
| **Finalite**                           | Permettre la creation d'organisations (laboratoires, universites) et la gestion de leurs membres avec des roles differencies.     |
| **Base legale**                        | Execution du contrat (RGPD Art. 6.1.b) — fonctionnalite necessaire a l'utilisation collaborative de la plateforme.                |
| **Categories de personnes concernees** | Utilisateurs membres d'organisations sur la plateforme.                                                                           |
| **Categories de donnees**              | Nom de l'organisation, description, type, site web, roles des membres au sein de l'organisation.                                  |
| **Destinataires**                      | Membres de l'organisation (selon leur role). Equipe technique OLS (administration).                                               |
| **Duree de conservation**              | Duree de vie de l'organisation. Apres suppression : [A DEFINIR — delai de purge].                                                 |
| **Mesures de securite**                | Controle d'acces par role au sein de l'organisation. Controle d'acces global par role (RBAC). Communication chiffree (HTTPS/TLS). |

---

## Traitement 8 — Authentification via Google OAuth

| Champ                                  | Description                                                                                                                                                                                                                                                                          |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Nom du traitement**                  | Authentification via compte Google (OAuth 2.0)                                                                                                                                                                                                                                       |
| **Finalite**                           | Permettre aux utilisateurs de s'authentifier a la plateforme OLS en utilisant leur compte Google, sans creer de mot de passe local.                                                                                                                                                  |
| **Base legale**                        | Consentement explicite (RGPD Art. 6.1.a) — l'utilisateur initie volontairement la connexion via Google et consent aux permissions demandees lors du flux OAuth.                                                                                                                      |
| **Categories de personnes concernees** | Utilisateurs choisissant l'option "Se connecter avec Google".                                                                                                                                                                                                                        |
| **Categories de donnees**              | Adresse email, prenom, nom, identifiant unique Google (sub), photo de profil (URL, optionnelle). Aucune donnee supplementaire (acces aux contacts, emails, drive, etc.) n'est demandee.                                                                                              |
| **Destinataires**                      | Equipe technique OLS (stockage de l'identifiant Google et de l'email). Sous-traitant : Google LLC (traitement du flux OAuth).                                                                                                                                                        |
| **Duree de conservation**              | Identifiant Google et email conserves pour la duree de vie du compte OLS. Apres suppression du compte : 30 jours (anonymisation).                                                                                                                                                    |
| **Mesures de securite**                | Flux OAuth 2.0 conforme (Authorization Code Flow avec state anti-CSRF). Tokens Google non conserves cote OLS apres le flux d'authentification initial. Verification de l'email Google (emailVerified) obligatoire avant attribution d'un compte. Communication chiffree (HTTPS/TLS). |
| **Transfert hors UE**                  | Oui — Google LLC, Etats-Unis. Mecanisme : Clauses Contractuelles Types (CCT) et EU-U.S. Data Privacy Framework.                                                                                                                                                                      |

---

## Traitement 9 — Envoi d'emails transactionnels

| Champ                                  | Description                                                                                                                                     |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Nom du traitement**                  | Envoi d'emails transactionnels                                                                                                                  |
| **Finalite**                           | Envoyer des emails lies au fonctionnement du service : verification d'adresse email, reinitialisation de mot de passe, notifications par email. |
| **Base legale**                        | Execution du contrat (RGPD Art. 6.1.b) — necessaire au fonctionnement du compte utilisateur.                                                    |
| **Categories de personnes concernees** | Utilisateurs de la plateforme.                                                                                                                  |
| **Categories de donnees**              | Adresse email, prenom, nom, contenu du message transactionnel.                                                                                  |
| **Destinataires**                      | Sous-traitant : Infomaniak (SMTP, envoi d'emails).                                                                                              |
| **Duree de conservation**              | Emails envoyes non conserves cote OLS. Retention chez Infomaniak : selon leurs CGU.                                                             |
| **Mesures de securite**                | Communication SMTP chiffree (TLS). Aucun stockage du contenu des emails cote serveur OLS.                                                       |

---

## Sous-traitants

| Sous-traitant           | Finalite                                  | Donnees transmises                      | Localisation    | Garanties                                                           |
| ----------------------- | ----------------------------------------- | --------------------------------------- | --------------- | ------------------------------------------------------------------- |
| Google (OAuth)          | Authentification via compte Google        | Email, nom, prenom, identifiant externe | UE / Etats-Unis | Data Processing Addendum Google, clauses contractuelles types (CCT) |
| CAS Universite de Lille | Authentification via compte universitaire | Email, identifiant externe              | France          | Convention avec l'universite [A REMPLIR]                            |
| Infomaniak              | Envoi d'emails transactionnels (SMTP)     | Adresse email, contenu du message       | Suisse          | LPD suisse (adequation reconnue par l'UE), DPA Infomaniak           |

---

## Transferts hors Union europeenne

| Destinataire   | Pays       | Mecanisme de transfert                                              |
| -------------- | ---------- | ------------------------------------------------------------------- |
| Google (OAuth) | Etats-Unis | Clauses contractuelles types (CCT) / EU-U.S. Data Privacy Framework |
| Infomaniak     | Suisse     | Decision d'adequation de la Commission europeenne                   |

---

## Mesures de securite generales

- **Chiffrement en transit** : HTTPS/TLS sur toutes les communications.
- **Chiffrement des secrets** : mots de passe haches (argon2id), refresh tokens stockes en SHA-256.
- **Authentification** : JWT stateless, tokens transmis via cookies httpOnly (Secure, SameSite=Lax).
- **Gestion des sessions** : access token 15 minutes, refresh token 7 jours, maximum 3 sessions simultanees.
- **Controle d'acces** : RBAC (Role-Based Access Control) avec roles differencies.
- **Infrastructure** : VPS Debian heberge chez [A REMPLIR par PO — fournisseur et localisation], acces SSH restreint, reverse proxy Caddy (HTTPS/TLS).
- **Sauvegardes** : pg_dump toutes les heures (tache planifiee `@hourly`), retention 720 dumps (≈ 30 jours), stockage objet SeaweedFS (bucket `ols-db-backups`), compression max (niveau 9). Transfert sur reseau Docker interne.
- **Journalisation** : historique des actions utilisateur pour tracabilite.
- **Gestion des vulnerabilites** : analyse statique de code sur chaque PR (SonarQube), scan securite hebdomadaire (Semgrep CE — apps/web), alertes dependances automatisees (Renovate). Images Docker epinglees sur des versions precises. Mises a jour appliquees de facon reguliere.

---

## Droits des personnes concernees

Les utilisateurs disposent des droits suivants conformement au RGPD :

| Droit                   | Modalites d'exercice                                                                                                                                                                                                  |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Acces (Art. 15)         | Export JSON complet via `GET /api/users/me/export` (accessible depuis les parametres — section "Mes donnees") ou sur demande par email au responsable de traitement.                                                  |
| Rectification (Art. 16) | Modifiable directement dans le profil utilisateur, ou sur demande.                                                                                                                                                    |
| Effacement (Art. 17)    | Suppression du compte via la plateforme ou sur demande.                                                                                                                                                               |
| Limitation (Art. 18)    | Sur demande aupres du responsable de traitement.                                                                                                                                                                      |
| Portabilite (Art. 20)   | Export JSON via `GET /api/users/me/export` (profil, sessions, contacts, annotations, notifications, historique, organisations, collections, tickets). Accessible depuis la section "Mes donnees" dans les parametres. |
| Opposition (Art. 21)    | Sur demande aupres du responsable de traitement.                                                                                                                                                                      |

**Delai de reponse** : 1 mois maximum (prolongeable de 2 mois en cas de complexite).

**Autorite de controle** : CNIL — Commission Nationale de l'Informatique et des Libertes (<www.cnil.fr>).
