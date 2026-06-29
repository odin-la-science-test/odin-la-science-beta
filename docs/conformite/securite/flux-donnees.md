---
title: 'Cartographie des flux de données'
description: 'Cartographie des flux de données personnelles.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'draft'
agdr_refs: ['AgDR-0133']
---

> **BROUILLON** — Document en cours de redaction. Contient des placeholders `[A REMPLIR]` a completer avant publication.

# Cartographie des flux de donnees

**Organisation** : [A REMPLIR — raison sociale]
**Date de creation** : 2026-03-27
**Derniere mise a jour** : 2026-03-27
**Version** : 1.0

---

## 1. Vue d'ensemble de l'architecture

```
                                   +---------------------+
                                   |   Google OAuth 2.0  |
                                   |  (accounts.google)  |
                                   +----------+----------+
                                              |
                                              | (2) HTTPS/OAuth
                                              |     [code auth]
                                              v
+-------------------+   (1) HTTPS    +--------+---------+   (5) HTTPS    +-------------------+
|                   | ------------->  |                  | ------------> |                   |
|   Navigateur      |   HTML/JS/CSS  |   Frontend SPA   |   API REST   |   Backend         |
|   (Utilisateur)   | <------------- |   React            |   JSON/JWT   |   NestJS     |
|                   |   (3) HTTPS    |   Vite           | <----------- |   NestJS          |
+-------------------+                +------------------+              +----+----+----+-----+
        |                                                                  |    |    |
        |                                                                  |    |    |
        | (4) HTTPS/CAS                                                    |    |    |
        v                                                                  |    |    |
+-------------------+                                                      |    |    |
|   CAS Univ Lille  |--- (4b) HTTPS/ticket validation ------>-------------+    |    |
|  (cas.univ-lille) |                                                           |    |
+-------------------+                                                           |    |
                                                                                |    |
                          +-----------------------------------------------------+    |
                          |                          |                                |
                          v                          v                                v
                 +-----------------+    +------------------+              +-----------------+
                 |   PostgreSQL    |    |     Redis        |              |    SeaweedFS    |
                 |   (donnees)     |    |   (cache/rate)   |              |   (fichiers)    |
                 +-----------------+    +------------------+              +-----------------+

                                                           +-------------------+
                          Backend ---- (6) TLS/SMTP -----> |   Infomaniak      |
                                                           |   (emails)        |
                                                           +-------------------+
```

---

## 2. Description detaillee des flux

### Flux 1 — Navigateur vers Frontend (SPA)

| Propriete              | Valeur                                                                                                |
| ---------------------- | ----------------------------------------------------------------------------------------------------- |
| **Source**             | Navigateur de l'utilisateur                                                                           |
| **Destination**        | Frontend SPA (React, serveur Vite / CDN en production). Versions exactes : voir `apps/web/README.md`. |
| **Protocole**          | HTTPS (TLS 1.2+)                                                                                      |
| **Port**               | 443 (production)                                                                                      |
| **Donnees transitant** | HTML, CSS, JavaScript, assets statiques. Aucune donnee utilisateur sensible a ce stade.               |
| **Chiffrement**        | TLS en transit. Headers HSTS forcent HTTPS.                                                           |
| **Authentification**   | Aucune — contenu statique public.                                                                     |

---

### Flux 2 — Navigateur vers Google OAuth

| Propriete              | Valeur                                                                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Source**             | Navigateur de l'utilisateur (redirection depuis le frontend)                                                                                                              |
| **Destination**        | Google OAuth 2.0 (`accounts.google.com`)                                                                                                                                  |
| **Protocole**          | HTTPS (TLS 1.2+)                                                                                                                                                          |
| **Donnees transitant** | Aller : client_id, redirect_uri, scope (email, profile). Retour : code d'autorisation.                                                                                    |
| **Chiffrement**        | TLS en transit (gere par Google).                                                                                                                                         |
| **Authentification**   | OAuth 2.0 Authorization Code Flow.                                                                                                                                        |
| **Callback**           | Le navigateur redirige vers le backend avec le code d'autorisation. Le backend echange le code contre un access token aupres de Google, puis cree une session JWT locale. |

---

### Flux 3 — Frontend vers Backend (API REST)

| Propriete              | Valeur                                                                                                                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Source**             | Frontend SPA (React)                                                                                                                                                                                                      |
| **Destination**        | Backend NestJS                                                                                                                                                                                                            |
| **Protocole**          | HTTPS (TLS 1.2+)                                                                                                                                                                                                          |
| **Port**               | 443 (production)                                                                                                                                                                                                          |
| **Format**             | JSON (requetes et reponses)                                                                                                                                                                                               |
| **Donnees transitant** | Requetes d'authentification (email, mot de passe), donnees metier (notes, contacts, annotations, notifications), tokens JWT (cookies httpOnly).                                                                           |
| **Chiffrement**        | TLS en transit.                                                                                                                                                                                                           |
| **Authentification**   | JWT via cookies httpOnly (Secure, SameSite=Lax). Access token (15 min), refresh token (7 jours).                                                                                                                          |
| **Protection**         | Rate limiting (5 req/min sur auth), validation des entrees, sanitization HTML via regex strip cote backend (limitation : ne couvre pas tous les vecteurs XSS — migration vers `sanitize-html` (npm) prevue), headers CSP. |

---

### Flux 4 — Navigateur vers CAS Universite de Lille

| Propriete              | Valeur                                                                                                                                                                                 |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Source**             | Navigateur de l'utilisateur (redirection depuis le frontend)                                                                                                                           |
| **Destination**        | CAS Universite de Lille (`cas.univ-lille.fr`)                                                                                                                                          |
| **Protocole**          | HTTPS (TLS 1.2+)                                                                                                                                                                       |
| **Donnees transitant** | Aller : service URL. Retour : ticket CAS.                                                                                                                                              |
| **Chiffrement**        | TLS en transit (gere par l'universite).                                                                                                                                                |
| **Authentification**   | Protocole CAS (Central Authentication Service).                                                                                                                                        |
| **Callback**           | Le navigateur redirige vers le backend avec le ticket CAS. Le backend valide le ticket aupres du serveur CAS (flux 4b, serveur-a-serveur via HTTPS), puis cree une session JWT locale. |

---

### Flux 5 — Backend vers PostgreSQL

| Propriete                      | Valeur                                                                                                                              |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| **Source**                     | Backend NestJS                                                                                                                      |
| **Destination**                | PostgreSQL                                                                                                                          |
| **Protocole**                  | TCP/PostgreSQL wire protocol                                                                                                        |
| **Port**                       | 5432 (interne Docker)                                                                                                               |
| **Donnees transitant**         | Toutes les donnees metier : comptes utilisateurs, sessions, contacts, notes, annotations, historique, notifications, organisations. |
| **Chiffrement**                | Reseau bridge Docker interne (non expose publiquement). Pas de TLS JDBC — reseau prive isole accepte pour MVP.                      |
| **Authentification**           | Credentials PostgreSQL (utilisateur/mot de passe).                                                                                  |
| **Donnees sensibles stockees** | Mots de passe haches (argon2id), refresh tokens haches (SHA-256), adresses IP, emails.                                              |

---

### Flux 5b — Backend vers Redis

| Propriete              | Valeur                                                                                                                                                         |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Source**             | Backend NestJS                                                                                                                                                 |
| **Destination**        | Redis                                                                                                                                                          |
| **Protocole**          | TCP/Redis protocol (RESP)                                                                                                                                      |
| **Port**               | 6379 (interne Docker)                                                                                                                                          |
| **Donnees transitant** | Compteurs de rate limiting, cache applicatif, donnees temporaires de session.                                                                                  |
| **Chiffrement**        | Reseau bridge Docker interne (non expose publiquement). Pas de TLS Redis — reseau prive isole accepte pour MVP. Authentification par mot de passe obligatoire. |
| **Authentification**   | Redis password requis en prod et dev (configure via `REDIS_PASSWORD` dans les variables d'environnement).                                                      |
| **Duree de retention** | TTL court (donnees ephemeres).                                                                                                                                 |

---

### Flux 5c — Backend vers SeaweedFS

| Propriete              | Valeur                                                                                                                                                                                               |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Source**             | Backend NestJS                                                                                                                                                                                       |
| **Destination**        | SeaweedFS (stockage objet S3-compatible ; client applicatif minio-js inchange)                                                                                                                       |
| **Protocole**          | HTTPS / API S3                                                                                                                                                                                       |
| **Port**               | 8333 (S3, interne Docker)                                                                                                                                                                            |
| **Donnees transitant** | Fichiers uploades par les utilisateurs (images, documents).                                                                                                                                          |
| **Chiffrement**        | Reseau bridge Docker interne (non expose publiquement). Pas de TLS SeaweedFS interne — reseau prive isole accepte pour MVP. Pas de chiffrement at-rest SeaweedFS configure (a activer en post-beta). |
| **Authentification**   | Access key / Secret key S3.                                                                                                                                                                          |

---

### Flux 6 — Backend vers Infomaniak SMTP

| Propriete              | Valeur                                                                                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Source**             | Backend NestJS                                                                                                                                                           |
| **Destination**        | Infomaniak SMTP (`mail.infomaniak.com`)                                                                                                                                  |
| **Protocole**          | SMTP sur TLS (STARTTLS ou SMTPS)                                                                                                                                         |
| **Port**               | 587 (STARTTLS) ou 465 (SMTPS)                                                                                                                                            |
| **Donnees transitant** | Emails de verification, notifications, reinitialisation de mot de passe. Contiennent : adresse email du destinataire, contenu du message, liens avec tokens temporaires. |
| **Chiffrement**        | TLS en transit.                                                                                                                                                          |
| **Authentification**   | Credentials SMTP (utilisateur/mot de passe).                                                                                                                             |

---

## 3. Recapitulatif des points de chiffrement

| Donnee                        | Methode                                                                                       | Quand                 |
| ----------------------------- | --------------------------------------------------------------------------------------------- | --------------------- |
| Communications client-serveur | TLS 1.2+ (HTTPS)                                                                              | En transit            |
| Mots de passe utilisateurs    | argon2id (algorithme resistant aux attaques GPU, implemente via la bibliotheque `argon2` npm) | Au repos (PostgreSQL) |
| Refresh tokens                | SHA-256 (hashage)                                                                             | Au repos (PostgreSQL) |
| Emails sortants               | TLS (SMTP)                                                                                    | En transit            |
| Communications OAuth/CAS      | TLS (HTTPS)                                                                                   | En transit            |
| Donnees PostgreSQL au repos   | Pas de TDE configure — volume Docker non chiffre (acceptable MVP, a evaluer pre-prod)         | Au repos              |
| Fichiers SeaweedFS au repos   | Pas de SSE configure — volume Docker non chiffre (acceptable MVP, a activer en post-beta)     | Au repos              |

---

## 4. Points d'attention et recommandations

| Point                             | Statut            | Recommandation                                                                                      |
| --------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------- |
| Chiffrement JDBC (PostgreSQL)     | Accepte (MVP)     | Reseau Docker interne isole. TLS JDBC a activer si migration vers PaaS PostgreSQL externe.          |
| Authentification Redis (password) | OK                | `REDIS_PASSWORD` obligatoire en prod et dev — enforced par `--requirepass` dans docker-compose.yml. |
| Chiffrement Redis TLS             | Accepte (MVP)     | Reseau Docker interne isole. A reevaluer si Redis expose hors Docker.                               |
| Chiffrement SeaweedFS at-rest     | Backlog post-beta | Activer SSE-S3 avant publication beta ouverte.                                                      |
| Chiffrement au repos PostgreSQL   | Backlog post-beta | TDE ou chiffrement volume disque VPS a activer avant publication beta ouverte.                      |
| Backup chiffrement                | A evaluer         | Chiffrer les sauvegardes de base de donnees et de fichiers.                                         |
| Rotation des secrets              | A planifier       | Mettre en place une rotation reguliere des credentials (SMTP, SeaweedFS, PostgreSQL, cles JWT).     |

---

## Historique des modifications

| Date       | Version | Auteur      | Description                    |
| ---------- | ------- | ----------- | ------------------------------ |
| 2026-03-27 | 1.0     | [A REMPLIR] | Creation initiale du document. |
