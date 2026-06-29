---
title: 'Politique de cookies — Odin La Science (OLS)'
description: 'Politique cookies et traceurs (ePrivacy Art. 82).'
last_updated: '2026-05-29'
audience: 'operator'
status: 'draft'
agdr_refs: ['AgDR-0198']
---

> **BROUILLON** — Document en cours de redaction. Contient des placeholders `[A REMPLIR]` a completer avant publication officielle.

# Politique de cookies — Odin La Science (OLS)

**Responsable de traitement** : [A REMPLIR — raison sociale]
**Date de derniere mise a jour** : 2026-04-24

---

## 1. Qu'est-ce qu'un cookie ?

Un cookie est un petit fichier texte depose sur votre navigateur lors de la visite d'un site web. Il permet au site de reconnaitre votre navigateur et de retenir certaines informations (comme votre session d'authentification).

---

## 2. Cookies utilises par OLS

OLS utilise exclusivement des **cookies fonctionnels strictement necessaires** au fonctionnement du service. Il n'y a pas de cookies publicitaires, de traçage tiers, ou de cookies d'analyse comportementale.

### 2.1 Cookie de session (httpOnly)

| Attribut        | Valeur                                                                         |
| --------------- | ------------------------------------------------------------------------------ |
| **Nom**         | `access_token` / `refresh_token` (noms exacts selon configuration)             |
| **Finalite**    | Maintenir la session d'authentification de l'utilisateur                       |
| **Type**        | Cookie de session + cookie persistant                                          |
| **Duree**       | Access token : 15 minutes. Refresh token : 7 jours.                            |
| **HttpOnly**    | Oui — inaccessible depuis JavaScript (protection XSS)                          |
| **Secure**      | Oui — transmis uniquement via HTTPS                                            |
| **SameSite**    | Lax — protection contre les attaques CSRF                                      |
| **Base legale** | Strictement necessaire (exempte de consentement — directive ePrivacy Art. 5.3) |

Ces cookies sont **indispensables** au fonctionnement du service d'authentification. Sans eux, la connexion a la plateforme est impossible.

### 2.2 Donnees de preferences (localStorage)

OLS utilise le **localStorage** du navigateur (pas des cookies) pour stocker les preferences d'interface de l'utilisateur :

| Cle                | Donnee stockee                                           | Duree              |
| ------------------ | -------------------------------------------------------- | ------------------ |
| `theme-storage`    | Theme visuel (clair/sombre/systeme), densite d'affichage | Illimitee (locale) |
| `ols-activity-bar` | Position de la barre d'activite                          | Illimitee (locale) |
| `language-storage` | Langue de l'interface                                    | Illimitee (locale) |

Ces donnees sont stockees localement sur votre appareil, ne sont pas transmises a des tiers, et sont supprimees en vidant le cache du navigateur.

---

## 3. Cookies tiers

OLS n'integre pas de services tiers generant des cookies de tierce partie (pas de Google Analytics, pas de Hotjar, pas de pixels publicitaires).

Le flux d'authentification Google OAuth peut deposer des cookies sur le domaine `accounts.google.com` lors de la connexion. Ces cookies sont soumis a la politique de confidentialite de Google.

---

## 4. Gestion des cookies

Les cookies `httpOnly` sont geres automatiquement par votre navigateur et ne peuvent pas etre supprimes manuellement depuis JavaScript. Vous pouvez les supprimer via les parametres de votre navigateur.

La deconnexion de la plateforme OLS supprime le refresh token cote serveur et efface les cookies de session.

---

## 5. Base legale

Les cookies de session OLS sont strictement necessaires a la fourniture du service d'authentification. A ce titre, ils sont **exemptes de consentement** conformement a l'article 5.3 de la directive ePrivacy et a la recommandation de la CNIL (deliberation n°2020-092).

---

## 6. Contact

Pour toute question relative a l'utilisation des cookies : [A REMPLIR — email DPO ou contact]
