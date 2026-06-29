---
title: 'Procédure de gestion des incidents de sécurité'
description: 'Procédure de gestion des incidents de sécurité (notification CNIL 72h).'
last_updated: '2026-05-29'
audience: 'operator'
status: 'draft'
agdr_refs: ['AgDR-0131']
---

> **BROUILLON** — Document en cours de redaction. Contient des placeholders `[A REMPLIR]` a completer avant publication.

# Procedure de gestion des incidents de securite

**Organisation** : [A REMPLIR — raison sociale]
**Responsable** : [A REMPLIR — RSSI, nom, contact]
**Date de creation** : 2026-03-27
**Derniere mise a jour** : 2026-03-27
**Version** : 1.0

---

## 1. Objet

Cette procedure definit le processus de detection, de traitement et de suivi des incidents de securite de l'information affectant la plateforme Odin La Science (OLS). Elle s'applique a l'ensemble de l'equipe et des sous-traitants ayant acces aux systemes OLS.

---

## 2. Definition d'un incident de securite

Un incident de securite est tout evenement ayant un impact reel ou potentiel sur la confidentialite, l'integrite ou la disponibilite des systemes ou des donnees d'OLS.

**Exemples** :

- Acces non autorise a des donnees utilisateurs.
- Exploitation d'une vulnerabilite (injection SQL, XSS, IDOR).
- Compromission d'un compte utilisateur ou administrateur.
- Fuite de donnees personnelles.
- Attaque par deni de service (DoS/DDoS).
- Compromission d'un serveur ou d'un conteneur.
- Detection d'un malware dans un fichier uploade.
- Perte ou destruction non prevue de donnees.
- Utilisation abusive d'un compte a privileges.

---

## 3. Niveaux de severite

| Niveau       | Criteres                                                                                                     | Exemples OLS                                                                                                                                            | Delai de reaction     |
| ------------ | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| **Critique** | Fuite massive de donnees personnelles. Compromission totale d'un systeme. Service completement indisponible. | Base de donnees PostgreSQL exposee. Cle JWT secrete compromise. Ransomware sur le serveur de production.                                                | Immediat (< 1 heure). |
| **Majeur**   | Fuite limitee de donnees personnelles. Compromission partielle. Degradation significative du service.        | Acces non autorise aux donnees de plusieurs utilisateurs. Vulnerabilite exploitee activement. Panne prolongee d'un composant critique.                  | < 4 heures.           |
| **Mineur**   | Tentative d'attaque detectee et bloquee. Anomalie sans impact confirme. Degradation limitee.                 | Pic de tentatives de brute force (bloquees par le rate limiting). Vulnerabilite decouverte mais non exploitee. Panne breve d'un composant non critique. | < 24 heures.          |

---

## 4. Contacts et escalade

| Role                      | Nom         | Contact                         | Disponibilite |
| ------------------------- | ----------- | ------------------------------- | ------------- |
| **RSSI**                  | [A REMPLIR] | [A REMPLIR — email, telephone]  | [A REMPLIR]   |
| **DPO**                   | [A REMPLIR] | [A REMPLIR — email, telephone]  | [A REMPLIR]   |
| **Direction**             | [A REMPLIR] | [A REMPLIR — email, telephone]  | [A REMPLIR]   |
| **Responsable technique** | [A REMPLIR] | [A REMPLIR — email, telephone]  | [A REMPLIR]   |
| **Hebergeur**             | [A REMPLIR] | [A REMPLIR — support technique] | [A REMPLIR]   |

### Matrice d'escalade

| Severite | Notification immediate                 | Notification sous 4h                     | Information      |
| -------- | -------------------------------------- | ---------------------------------------- | ---------------- |
| Critique | RSSI, Direction, Responsable technique | DPO, Hebergeur                           | Toute l'equipe   |
| Majeur   | RSSI, Responsable technique            | DPO (si donnees personnelles), Direction | Equipe concernee |
| Mineur   | Responsable technique                  | RSSI                                     | —                |

---

## 5. Processus de gestion des incidents

### Phase 1 — Detection

**Objectif** : identifier l'incident le plus rapidement possible.

**Sources de detection** :

- Monitoring applicatif et alerting (logs, metriques).
- Signalement par un utilisateur ou un membre de l'equipe.
- Signalement par un tiers (chercheur en securite, CERT, sous-traitant).
- Analyse des logs d'audit trail du backend.
- Outils d'analyse des dependances (alertes CVE).
- Detection automatique (rate limiting declenche, tentatives de connexion anormales).

**Actions** :

1. Consigner la date et l'heure de detection.
2. Identifier la source du signalement.
3. Rassembler les premieres informations disponibles.
4. Notifier le RSSI ou le responsable technique selon la matrice d'escalade.

---

### Phase 2 — Classification

**Objectif** : evaluer la severite et l'impact de l'incident.

**Actions** :

1. Determiner la nature de l'incident (confidentialite, integrite, disponibilite).
2. Evaluer le perimetre : quels systemes, quelles donnees, combien d'utilisateurs.
3. Attribuer un niveau de severite (critique, majeur, mineur).
4. Determiner si des donnees personnelles sont concernees (obligation RGPD).
5. Ouvrir un rapport d'incident (voir template en section 8).

---

### Phase 3 — Confinement

**Objectif** : limiter la propagation et l'impact de l'incident.

**Actions selon le type d'incident** :

| Situation               | Mesures de confinement                                                                                                      |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Compte compromis        | Revoquer toutes les sessions de l'utilisateur (suppression des refresh tokens). Forcer la reinitialisation du mot de passe. |
| Vulnerabilite exploitee | Desactiver l'endpoint ou la fonctionnalite concernee. Deployer un correctif d'urgence si possible.                          |
| Fuite de donnees        | Identifier et couper la source de la fuite. Preserver les preuves (logs, snapshots).                                        |
| Compromission serveur   | Isoler le serveur du reseau. Ne pas eteindre (preservation des preuves en memoire).                                         |
| DDoS / surcharge        | Activer les protections reseau (WAF, filtrage IP). Augmenter les capacites si possible.                                     |
| Malware dans un fichier | Supprimer le fichier de SeaweedFS. Identifier les utilisateurs ayant telecharge le fichier.                                 |

**Important** : toute action de confinement doit etre documentee avec horodatage.

---

### Phase 4 — Investigation

**Objectif** : comprendre l'origine, le vecteur et l'etendue de l'incident.

**Actions** :

1. Collecter et preserver les preuves :
   - Logs applicatifs du backend NestJS.
   - Logs d'acces serveur.
   - Audit trail en base de donnees.
   - Logs Redis (rate limiting, sessions).
   - Logs Docker / systeme.
2. Reconstituer la chronologie de l'incident.
3. Identifier le vecteur d'attaque (comment l'attaquant est entre).
4. Evaluer l'etendue exacte de la compromission (donnees accedees, modifiees, exfiltrees).
5. Identifier les utilisateurs potentiellement affectes.

---

### Phase 5 — Remediation

**Objectif** : eliminer la cause de l'incident et restaurer le service.

**Actions** :

1. Corriger la vulnerabilite ou la faille exploitee.
2. Deployer le correctif en production.
3. Reinitialiser les credentials compromis (tokens JWT, mots de passe, cles API).
4. Restaurer les donnees si necessaire (depuis les sauvegardes).
5. Verifier l'integrite des systemes et des donnees apres remediation.
6. Confirmer que le vecteur d'attaque est neutralise.

---

### Phase 6 — Communication

**Objectif** : informer les parties prenantes selon les obligations legales et contractuelles.

#### 6.1 Notification a la CNIL (RGPD Art. 33)

**Obligatoire si** : l'incident constitue une violation de donnees personnelles susceptible d'engendrer un risque pour les droits et libertes des personnes.

| Critere         | Detail                                                                                                                                                                  |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Delai**       | 72 heures maximum apres la prise de connaissance de la violation.                                                                                                       |
| **Contenu**     | Nature de la violation, categories et nombre de personnes concernees, categories et nombre de donnees concernees, consequences probables, mesures prises et envisagees. |
| **Canal**       | Teleservice de notification sur le site de la CNIL (`notifications.cnil.fr`).                                                                                           |
| **Responsable** | DPO [A REMPLIR] en coordination avec le RSSI.                                                                                                                           |

**Si le delai de 72h ne peut etre respecte** : notification initiale dans les 72h avec les informations disponibles, puis notification complementaire dans les meilleurs delais.

#### 6.2 Notification aux utilisateurs (RGPD Art. 34)

**Obligatoire si** : la violation est susceptible d'engendrer un risque eleve pour les droits et libertes des personnes concernees.

| Critere         | Detail                                                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Delai**       | Dans les meilleurs delais (sans retard injustifie).                                                                                  |
| **Contenu**     | Description claire de la violation, consequences probables, mesures prises, recommandations (changement de mot de passe, vigilance). |
| **Canal**       | Email individuel aux utilisateurs concernes. Notification in-app si le service est accessible.                                       |
| **Responsable** | DPO [A REMPLIR] en coordination avec le RSSI et la Direction.                                                                        |

**Exceptions** (Art. 34.3) : la notification aux personnes n'est pas requise si les donnees etaient chiffrees ou si des mesures ont ete prises rendant la violation sans consequence.

#### 6.3 Communication interne

- Informer l'equipe selon la matrice d'escalade.
- Briefing de l'equipe technique sur les mesures prises.
- Communication a la Direction sur l'impact et les actions en cours.

---

### Phase 7 — Post-mortem

**Objectif** : tirer les enseignements de l'incident et ameliorer les defenses.

**Delai** : a realiser dans les 5 jours ouvrables suivant la cloture de l'incident.

**Contenu du post-mortem** :

1. Chronologie detaillee de l'incident.
2. Cause racine (root cause).
3. Analyse de la reponse : ce qui a fonctionne, ce qui n'a pas fonctionne.
4. Impact reel confirme (donnees, utilisateurs, duree d'indisponibilite).
5. Actions correctives a mettre en oeuvre (avec responsable et echeance).
6. Mise a jour de la matrice des risques (`securite/matrice-risques.md`) si necessaire.

**Diffusion** : RSSI, Direction, equipe technique. Archive dans le registre des incidents.

---

## 6. Registre des incidents

Chaque incident doit etre enregistre dans un registre (format a definir : fichier, outil de ticketing) avec les informations suivantes :

| Champ                           | Description                                                    |
| ------------------------------- | -------------------------------------------------------------- |
| Identifiant                     | Numero unique (INC-YYYY-NNN).                                  |
| Date de detection               | Date et heure.                                                 |
| Source de detection             | Monitoring, signalement utilisateur, signalement externe, etc. |
| Description                     | Resume de l'incident.                                          |
| Severite                        | Critique / Majeur / Mineur.                                    |
| Donnees personnelles concernees | Oui / Non. Si oui : type et nombre.                            |
| Notification CNIL               | Oui / Non. Si oui : date de notification.                      |
| Notification utilisateurs       | Oui / Non. Si oui : date et nombre de personnes notifiees.     |
| Mesures de confinement          | Actions prises.                                                |
| Cause racine                    | Resultat de l'investigation.                                   |
| Mesures correctives             | Actions mises en oeuvre.                                       |
| Date de cloture                 | Date de resolution.                                            |
| Post-mortem                     | Lien vers le document de post-mortem.                          |

---

## 7. Exercices et tests

| Activite                                          | Frequence                                | Responsable      |
| ------------------------------------------------- | ---------------------------------------- | ---------------- |
| Test de la procedure d'incident (exercice simule) | [A DEFINIR — recommande : annuel]        | RSSI [A REMPLIR] |
| Revue du registre des incidents                   | [A DEFINIR — recommande : trimestrielle] | RSSI [A REMPLIR] |
| Mise a jour de la procedure                       | Annuelle ou apres chaque incident majeur | RSSI [A REMPLIR] |

---

## 8. Template de rapport d'incident

```
=============================================================
RAPPORT D'INCIDENT DE SECURITE
=============================================================

Identifiant       : INC-YYYY-NNN
Date de detection  : YYYY-MM-DD HH:MM (UTC)
Detecte par        :
Severite           : [ ] Critique  [ ] Majeur  [ ] Mineur

-------------------------------------------------------------
1. DESCRIPTION DE L'INCIDENT
-------------------------------------------------------------
Resume :

Systemes affectes :

Donnees concernees :

Nombre d'utilisateurs potentiellement affectes :

-------------------------------------------------------------
2. CHRONOLOGIE
-------------------------------------------------------------
YYYY-MM-DD HH:MM — [evenement]
YYYY-MM-DD HH:MM — [evenement]
YYYY-MM-DD HH:MM — [evenement]

-------------------------------------------------------------
3. DONNEES PERSONNELLES
-------------------------------------------------------------
Des donnees personnelles sont-elles concernees ? [ ] Oui  [ ] Non

Si oui :
- Categories de donnees :
- Nombre de personnes concernees :
- Notification CNIL requise :    [ ] Oui  [ ] Non
- Date de notification CNIL :
- Notification utilisateurs :    [ ] Oui  [ ] Non
- Date de notification utilisateurs :

-------------------------------------------------------------
4. CONFINEMENT
-------------------------------------------------------------
Mesures prises :

-------------------------------------------------------------
5. INVESTIGATION
-------------------------------------------------------------
Vecteur d'attaque :

Cause racine :

Etendue de la compromission :

-------------------------------------------------------------
6. REMEDIATION
-------------------------------------------------------------
Correctifs appliques :

Date de restauration du service :

-------------------------------------------------------------
7. ACTIONS CORRECTIVES
-------------------------------------------------------------
| Action | Responsable | Echeance | Statut |
|--------|-------------|----------|--------|
|        |             |          |        |

-------------------------------------------------------------
8. POST-MORTEM
-------------------------------------------------------------
Ce qui a bien fonctionne :

Ce qui doit etre ameliore :

Lecons apprises :

-------------------------------------------------------------
Redige par :
Date :
Valide par :
Date :
=============================================================
```

---

## Historique des modifications

| Date       | Version | Auteur      | Description                    |
| ---------- | ------- | ----------- | ------------------------------ |
| 2026-03-27 | 1.0     | [A REMPLIR] | Creation initiale du document. |
