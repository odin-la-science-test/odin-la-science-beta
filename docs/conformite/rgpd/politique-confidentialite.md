---
title: 'Politique de confidentialité — Odin La Science (OLS)'
description: 'Politique de confidentialité (RGPD Art. 13/14) — traitements, droits, durées.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'draft'
agdr_refs: ['AgDR-0198', 'AgDR-0133']
---

> **BROUILLON** — Document en cours de redaction. Contient des placeholders `[A REMPLIR]` a completer avant publication.

# Politique de confidentialite — Odin La Science (OLS)

**Derniere mise a jour :** [A REMPLIR]
**Version :** 1.0

---

## 1. Responsable du traitement

| Information                               | Valeur      |
| ----------------------------------------- | ----------- |
| Raison sociale                            | [A REMPLIR] |
| SIRET                                     | [A REMPLIR] |
| Adresse                                   | [A REMPLIR] |
| Email de contact                          | [A REMPLIR] |
| Delegue a la Protection des Donnees (DPO) | [A REMPLIR] |

---

## 2. Presentation du service

Odin La Science (OLS) est une plateforme SaaS d'apprentissage en sciences (bacteriologie, mycologie, entre autres) destinee aux laboratoires et universites. Elle propose des modules pedagogiques interactifs et une messagerie instantanee integree.

---

## 3. Donnees personnelles collectees

### 3.1 Donnees de compte

| Donnee                                              | Finalite                      | Base legale          |
| --------------------------------------------------- | ----------------------------- | -------------------- |
| Email                                               | Identification, communication | Execution du contrat |
| Prenom et nom                                       | Personnalisation du profil    | Execution du contrat |
| Mot de passe (hashe)                                | Authentification              | Execution du contrat |
| Avatar                                              | Personnalisation du profil    | Consentement         |
| Fournisseur d'authentification (local, Google, CAS) | Gestion de la connexion       | Execution du contrat |

Le mot de passe n'est jamais stocke en clair. Seule une empreinte cryptographique irreversible est conservee.

### 3.2 Donnees de session

| Donnee                                                     | Finalite                        | Base legale      |
| ---------------------------------------------------------- | ------------------------------- | ---------------- |
| Adresse IP                                                 | Securite, detection d'anomalies | Interet legitime |
| Informations appareil (navigateur, systeme d'exploitation) | Securite, gestion des sessions  | Interet legitime |
| Dates de connexion                                         | Audit de securite               | Interet legitime |

Le nombre de sessions simultanees est limite a 3 par utilisateur. Chaque utilisateur peut consulter et revoquer ses sessions actives depuis son espace personnel.

### 3.3 Carnet de contacts

| Donnee                | Finalite                                   | Base legale          |
| --------------------- | ------------------------------------------ | -------------------- |
| Nom, email, telephone | Gestion des contacts professionnels        | Execution du contrat |
| Organisation, poste   | Contextualisation du contact               | Execution du contrat |
| Notes                 | Information libre saisie par l'utilisateur | Execution du contrat |

### 3.4 Historique des actions

Les actions effectuees sur la plateforme sont tracees avec des instantanes (snapshots) JSON de l'etat avant et apres modification. Cette traçabilite permet l'audit, le suivi pedagogique et la resolution d'incidents.

**Base legale :** Interet legitime (securite et qualite du service).

### 3.5 Annotations

Les utilisateurs peuvent ajouter des notes textuelles sur les entites de la plateforme (modules, resultats, etc.). Ces annotations sont liees au compte de l'utilisateur.

**Base legale :** Execution du contrat.

### 3.6 Notifications

| Donnee                | Finalite                        | Base legale          |
| --------------------- | ------------------------------- | -------------------- |
| Titre et message      | Information de l'utilisateur    | Execution du contrat |
| Metadonnees associees | Routage et affichage contextuel | Execution du contrat |

### 3.7 Organisations

| Donnee                 | Finalite                       | Base legale          |
| ---------------------- | ------------------------------ | -------------------- |
| Nom, description, type | Structuration des groupes      | Execution du contrat |
| Site web               | Information complementaire     | Execution du contrat |
| Liste des membres      | Gestion des acces et des roles | Execution du contrat |

---

## 4. Authentification et gestion des sessions

### 4.1 Mecanisme d'authentification

OLS utilise un systeme de **JWT (JSON Web Token) stateless via cookies httpOnly** :

- **Access token** : duree de vie de **15 minutes**.
- **Refresh token** : duree de vie de **7 jours**.
- **Authentification a deux facteurs (MFA)** : optionnelle. Si activee, un secret TOTP est genere et stocke chiffre (AES-256-GCM) dans la base de donnees. Des codes de recuperation a usage unique (haches) sont fournis a l'activation. Aucune donnee biometrique n'est collectee.

### 4.2 Cookies d'authentification

OLS utilise des cookies **httpOnly** strictement necessaires a l'authentification. Ces cookies sont **inaccessibles au JavaScript** (protection XSS), marques **Secure** (HTTPS uniquement) et **SameSite=Lax** (protection CSRF).

- **Cookies** : les tokens sont transmis via des cookies **httpOnly** (inaccessibles au JavaScript), avec les attributs **Secure** (HTTPS uniquement) et **SameSite=Lax** (protection CSRF).

---

## 5. Durees de conservation

| Categorie de donnees   | Duree de conservation                               |
| ---------------------- | --------------------------------------------------- |
| Donnees de compte      | Duree de vie du compte + 30 jours apres suppression |
| Donnees de session     | 7 jours apres expiration de la session              |
| Historique des actions | 12 mois glissants                                   |
| Annotations            | Duree de vie du compte + 30 jours apres suppression |
| Notifications          | 90 jours                                            |
| Contacts               | Duree de vie du compte + 30 jours apres suppression |

A l'expiration de ces delais, les donnees sont supprimees ou anonymisees de maniere irreversible.

---

## 6. Sous-traitants et transferts de donnees

| Sous-traitant           | Service                        | Localisation    | Garanties                                                       |
| ----------------------- | ------------------------------ | --------------- | --------------------------------------------------------------- |
| Google (Google OAuth2)  | Authentification externe       | Etats-Unis / UE | Clauses contractuelles types (CCT), potentiel transfert hors UE |
| CAS Universite de Lille | Authentification universitaire | France (UE)     | Pas de transfert hors UE                                        |
| Infomaniak              | Envoi d'emails (SMTP)          | Suisse          | Decision d'adequation UE                                        |

Aucun sous-traitant n'a acces aux mots de passe des utilisateurs (ceux-ci sont hashes avant tout stockage).

---

## 7. Securite des donnees

OLS met en oeuvre les mesures suivantes pour proteger les donnees personnelles :

- Chiffrement des communications via HTTPS/TLS.
- Hashage cryptographique des mots de passe.
- Limitation a 3 sessions simultanees par utilisateur.
- Tokens d'acces a duree de vie courte (15 minutes).
- Journalisation des actions pour detection d'anomalies.
- Controle d'acces base sur les roles (RBAC).

---

## 8. Droits des utilisateurs

Conformement au Reglement General sur la Protection des Donnees (RGPD), vous disposez des droits suivants :

| Droit             | Description                                                           |
| ----------------- | --------------------------------------------------------------------- |
| **Acces**         | Obtenir une copie de l'ensemble de vos donnees personnelles.          |
| **Rectification** | Corriger des donnees inexactes ou incompletes.                        |
| **Effacement**    | Demander la suppression de vos donnees personnelles.                  |
| **Portabilite**   | Recevoir vos donnees dans un format structure et lisible par machine. |
| **Limitation**    | Demander la restriction du traitement de vos donnees.                 |
| **Opposition**    | Vous opposer au traitement de vos donnees pour des motifs legitimes.  |

### 8.1 Comment exercer vos droits

Pour exercer l'un de ces droits, contactez-nous a l'adresse : **[A REMPLIR]**.

Nous nous engageons a repondre dans un delai d'**un mois** a compter de la reception de votre demande, conformement a la reglementation.

### 8.2 Fonctionnalites disponibles dans l'application

- **Gestion des sessions** : vous pouvez consulter vos sessions actives et revoquer celles de votre choix directement depuis votre espace personnel.
- **Export de donnees** : vous pouvez exporter l'ensemble de vos donnees personnelles au format JSON depuis la section "Mes donnees" des parametres.
- **Suppression de compte** : vous pouvez demander la suppression de votre compte depuis la section "Mes donnees" des parametres. La suppression entraine l'anonymisation de votre profil et la suppression definitive de vos donnees personnelles.

---

## 9. Reclamation aupres de l'autorite de controle

Si vous estimez que le traitement de vos donnees personnelles constitue une violation du RGPD, vous avez le droit d'introduire une reclamation aupres de la **Commission Nationale de l'Informatique et des Libertes (CNIL)** :

- Site web : [https://www.cnil.fr](https://www.cnil.fr)
- Adresse : 3 Place de Fontenoy, TSA 80715, 75334 Paris Cedex 07

---

## 10. Modifications de cette politique

Nous nous reservons le droit de modifier cette politique de confidentialite a tout moment. En cas de modification substantielle, les utilisateurs seront informes via une notification sur la plateforme. La date de derniere mise a jour figure en haut de ce document.

---

## 11. Contact

Pour toute question relative a cette politique de confidentialite ou au traitement de vos donnees personnelles :

- **Email :** [A REMPLIR]
- **DPO :** [A REMPLIR]
