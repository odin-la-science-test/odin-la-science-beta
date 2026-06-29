---
title: 'Plan de mise en conformité — OLS'
description: 'Plan de mise en conformité LCEN / RGPD / ePrivacy de la plateforme OLS.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'review'
agdr_refs: ['AgDR-0198', 'AgDR-0133', 'AgDR-0131']
---

# Plan de mise en conformité — OLS

> Plan de travail progressif pour les tâches de conformité réalisables avec Claude Code.
> Basé sur l'analyse du backend (entités, données collectées, sécurité) et du frontend (routes, composants, i18n).

---

## Données personnelles collectées (constat actuel)

Avant de rédiger quoi que ce soit, voici ce que le backend collecte **réellement** :

| Donnée                          | Entité                                   | Finalité                        |
| ------------------------------- | ---------------------------------------- | ------------------------------- |
| Email                           | `User`                                   | Authentification, communication |
| Prénom, Nom                     | `User`                                   | Identification                  |
| Mot de passe (hashé)            | `User`                                   | Authentification locale         |
| Adresse IP                      | `UserSession`                            | Sécurité, détection d'anomalies |
| Device info (navigateur, OS)    | `UserSession`                            | Gestion des sessions            |
| ID externe OAuth                | `User`                                   | Authentification Google/CAS     |
| Historique d'actions            | `HistoryEntry`                           | Traçabilité, audit              |
| Contacts (nom, email, tel, org) | `Contact`                                | Carnet d'adresses utilisateur   |
| Annotations                     | `Annotation`                             | Notes sur les entités           |
| Organisation, rôle              | `Organization`, `OrganizationMembership` | Gestion des équipes             |

**Cookies** : Cookies httpOnly strictement necessaires pour l'authentification (JWT stateless). Aucun cookie de tracking. Pas de bandeau de consentement requis (cookies strictement necessaires au sens du RGPD/ePrivacy).
**Tiers** : Google OAuth, CAS Université de Lille, Infomaniak (SMTP).

---

## Phase 1 — Documentation RGPD (pas de code)

> Objectif : Produire les documents de conformité RGPD basés sur les données réelles du backend.

### 1.1 Registre des traitements (`conformite/rgpd/registre-traitements.md`)

- [x] Lister chaque traitement (authentification, sessions, historique, contacts, notifications)
- [x] Pour chaque traitement : finalité, base légale, données concernées, durée de conservation, destinataires
- [x] Identifier les sous-traitants (Infomaniak, Google, hébergeur)
- [ ] Remplir les champs `[À REMPLIR]` et `[À DÉFINIR]` (infos société, durées de conservation)
- **Statut** : 🔄 Rédigé — en attente des infos société
- **Difficulté** : Moyenne — nécessite des décisions business (durées de conservation)

### 1.2 Politique de confidentialité (`conformite/rgpd/politique-confidentialite.md`)

- [x] Identité du responsable de traitement (placeholder)
- [x] Données collectées et finalités
- [x] Base légale de chaque traitement
- [x] Durées de conservation
- [x] Droits des utilisateurs (accès, rectification, suppression, portabilité)
- [x] Contact DPO / responsable (placeholder)
- [x] Transferts hors UE (Google OAuth)
- [ ] Remplir les champs `[À REMPLIR]` (infos société, DPO, durées conservation)
- **Statut** : 🔄 Rédigé — en attente des infos société
- **Difficulté** : Moyenne — le contenu technique est connu, mais il faut des infos business (identité société, DPO)

### 1.3 Mentions légales (`conformite/legal/mentions-legales.md`)

- [x] Éditeur (raison sociale, SIRET, adresse, directeur de publication) — placeholders
- [x] Hébergeur (nom, adresse, contact) — placeholder
- [x] Propriété intellectuelle
- [x] Limitation de responsabilité
- [ ] Remplir les champs `[À REMPLIR]` (infos société, hébergeur)
- **Statut** : 🔄 Rédigé — en attente des infos société
- **Difficulté** : Faible — template standard, mais nécessite les infos société

### 1.4 CGU — Conditions Générales d'Utilisation (`conformite/legal/cgu.md`)

- [x] Objet du service
- [x] Conditions d'accès et d'inscription
- [x] Obligations de l'utilisateur
- [x] Propriété intellectuelle
- [x] Responsabilité
- [x] Résiliation / suppression de compte
- [x] Loi applicable, juridiction compétente
- [ ] Remplir les champs `[À REMPLIR]` (infos société, juridiction)
- [ ] ⚠️ Faire valider par un professionnel du droit avant publication
- **Statut** : 🔄 Brouillon rédigé — en attente validation juridique
- **Difficulté** : Moyenne — brouillon faisable, validation juridique recommandée

---

## Phase 2 — Pages légales frontend (code)

> Objectif : Créer les pages et routes manquantes dans le frontend.
> Prérequis : Phase 1 (on a besoin du contenu pour les pages)

### 2.1 Page Mentions Légales

- [x] Cree `src/pages/legal/mentions-legales-page.tsx`
- [x] Route `/mentions-legales` ajoutee (publique)
- [x] Cles i18n fr.json et en.json (section "legal")
- [x] Liens ajoutes dans le footer de la landing page
- **Statut** : ✅ Fait

### 2.2 Page Politique de Confidentialité

- [x] Cree `src/pages/legal/privacy-page.tsx`
- [x] Route `/privacy` branchee (plus de 404)
- [x] Cles i18n ajoutees
- **Statut** : ✅ Fait

### 2.3 Page CGU

- [x] Cree `src/pages/legal/terms-page.tsx`
- [x] Route `/terms` branchee (plus de 404)
- [x] Cles i18n ajoutees, mention "BROUILLON" affichee
- **Statut** : ✅ Fait

### 2.4 Bandeau cookies / consentement

- [x] L'app utilise uniquement des cookies httpOnly strictement necessaires (auth : access_token / refresh_token) : pas de bandeau requis (exemptes art. 82 loi Informatique et Libertes / ePrivacy / CNIL)
- [x] Documente dans la politique de confidentialite et les mentions legales
- **Statut** : ✅ Bandeau non requis (cookies strictement necessaires, documentes)

---

## Phase 3 — Endpoints RGPD backend (code)

> Objectif : Implémenter les droits des utilisateurs (RGPD Art. 15-20).

### 3.1 Export des donnees personnelles (droit d'acces / portabilite)

- [x] `GET /api/users/me/export` : JSON structure avec toutes les donnees
- [x] Inclut : profil, sessions, contacts, notes, annotations, notifications, historique, organisations, collections, partages, tickets
- [x] Service d'export en lecture seule (donnees jamais modifiees par l'export)
- **Statut** : ✅ Fait

### 3.2 Suppression de compte (droit a l'effacement)

- [x] `DELETE /api/users/me` avec confirmation par email
- [x] Anonymisation du profil (email, nom, mdp, avatar)
- [x] Hard-delete des donnees owned (contacts, notes, annotations, collections, partages, tickets, notifications)
- [x] Conservation historique (anonymise via le user pointer)
- [x] Revocation de toutes les sessions
- [x] Retrait des organisations
- [x] Service de suppression avec transaction atomique (rollback si erreur)
- **Statut** : ✅ Fait

### 3.3 Page frontend "Mes donnees"

- [x] Section "Mes donnees" dans les Settings (DataSection)
- [x] Bouton "Exporter mes donnees" (telechargement JSON)
- [x] Bouton "Supprimer mon compte" (AlertDialog, confirmation email, logout)
- [x] Composant AlertDialog cree (Radix)
- [x] 14 cles i18n ajoutees (fr + en)
- **Statut** : ✅ Fait

---

## Phase 4 — Audit accessibilité (code)

> Objectif : Évaluer et corriger la conformité RGAA/WCAG 2.2 AA du frontend.

### 4.1 Audit des composants UI de base

- [x] Boutons, inputs, dialogs, selects : Radix UI gere les roles ARIA
- [x] Contraste : placeholder input/textarea corrige (suppression opacite /80)
- [x] Labels et aria : auth-input-field corrige (aria-describedby, aria-invalid, role="alert")
- [x] Focus visible : OK partout (focus-visible:ring-2)
- [x] ToggleGroup : ajoute role="radiogroup", role="radio", aria-checked
- **Statut** : ✅ Corrige

### 4.2 Audit des pages principales

- [x] Login/Register : erreurs formulaire liees via aria-describedby
- [x] Shell : ajoute skip-to-content, balise main, lien sr-only
- [x] DataTable : ajoute scope="col", aria-sort, aria-label sur checkboxes
- [x] ActivityBar : remplace div par nav + aria-label
- [x] Breadcrumbs : ajoute aria-current="page" sur page courante
- **Statut** : ✅ Corrige

### 4.3 Corrections supplementaires

- [x] SVG decoratives : ajoute aria-hidden="true" (google-icon, auth pages)
- [x] SelectionCheckbox : ajoute role="checkbox", aria-checked, aria-label
- [x] Cles i18n ajoutees (skipToContent, activityBar.navLabel, common.selectRow)
- [ ] Audit visuel runtime recommande (Lighthouse, axe DevTools)
- **Statut** : ✅ Corrections code terminees

---

## Phase 5 — Audit et hardening securite backend (code)

> Objectif : Preparer le code backend pour passer un audit de securite (ISO 27001, pentest).
> Claude Code peut corriger le code mais pas delivrer la certification.

### 5.1 Headers HTTP de securite

- [x] Ajoute via Helmet (`main.ts`) : HSTS, X-Content-Type-Options, X-Frame-Options, CSP, Referrer-Policy, Permissions-Policy
- **Statut** : ✅ Corrige

### 5.2 Validation des entrees (OWASP)

- [x] Audite tous les DTOs : validation correcte (Zod via nestjs-zod — `z.string().min()`, `.max()`, `.email()` sur les `createZodDto`)
- [x] Validation des query params et DTOs : longueurs maximales, types, formats
- [x] Verifie les requetes SQL : pas d'injection (Prisma requetes parametrees)
- [x] Sanitization HTML cote backend
- [x] Ajoute whitelist MIME types sur les uploads QuickShare
- **Statut** : 🔄 Corrige (sauf sanitization Markdown)

### 5.3 Configuration securite production

- [x] Swagger desactive en prod : OK
- [x] Stack traces non exposees au client : OK (GlobalExceptionFilter — AgDR-0079)
- [x] Migrations schema appliquees en prod (verifiees) : OK
- [x] Politique mots de passe : corrige `ResetPasswordDto` (longueur minimale via `z.string().min()`)
- [x] Logs securises : pas de mots de passe/tokens logues
- [x] Ajoute `z.string().max(50000)` sur textContent QuickShare (`CreateTextShareDto`)
- **Statut** : ✅ Verifie et corrige

### 5.4 Gestion des sessions et tokens

- [x] Rotation refresh tokens : OK (validateAndRotateRefreshToken)
- [x] Hashage refresh tokens SHA-256 : OK (TokenHasher)
- [x] Expiration sessions : OK (cleanup scheduler)
- [x] Revocation en cascade : OK (logout revoque session/toutes sessions)
- [x] Anti-bruteforce : OK (5 req/min, blocage 15 min)
- **Statut** : ✅ Verifie, aucune correction necessaire

### 5.5 Audit des dependances

- [x] Dependances a jour (versions exactes : voir `apps/api/README.md`)
- [ ] Executer OWASP dependency-check pour CVE (necessite execution locale)
- **Statut** : 🔄 Verifie, scan CVE a executer

---

## Phase 6 — Audit et hardening securite frontend (code)

> Objectif : Preparer le code frontend pour passer un audit de securite.

### 6.1 Audit des vulnerabilites XSS

- [x] Aucun dangerouslySetInnerHTML ni innerHTML dans le code
- [x] react-markdown declare mais non utilise (pas de rendu HTML brut)
- [x] Aucune injection DOM non-echappee detectee
- **Statut** : ✅ Verifie, pas de faille XSS

### 6.2 Gestion des donnees sensibles cote client

- [x] Tokens JWT transmis via cookies httpOnly (plus de stockage en localStorage) : partialize ne persiste plus que user + isAuthenticated
- [x] Mot de passe en login-page.tsx : migre de useState vers useRef + nettoyage automatique
- [x] Pas de secrets/cles API dans le code source
- [x] Variables VITE\_\* : uniquement VITE_API_URL et VITE_APP_NAME (non sensibles)
- **Statut** : ✅ Corrige

### 6.3 Audit des dependances npm

- [x] Dependances a jour (versions exactes : voir `apps/web/README.md`)
- [ ] Executer `npm audit` pour scan CVE (necessite execution locale)
- **Statut** : 🔄 Verifie, scan CVE a executer

### 6.4 Configuration de build production

- [x] Source maps desactivees en prod : ajoute `build: { sourcemap: false }` dans vite.config.ts
- [x] CSP ajoute via meta tag dans index.html
- [x] TypeScript strict active : OK (strict, noUnusedLocals, noUnusedParameters, etc.)
- **Statut** : ✅ Corrige

---

## Phase 7 — Tests de securite (code)

> Objectif : Ecrire des tests automatises qui verifient les controles de securite.

### 7.1 Tests d'autorisation backend (21 tests)

- [x] 8 tests endpoints publics accessibles sans token
- [x] 7 tests endpoints proteges retournent 401 sans token
- [x] 6 tests tokens invalides/expires/malformes rejetes
- **Statut** : ✅ Fait — `security.integration.spec.ts`

### 7.2 Tests de validation des entrees (14 tests)

- [x] 6 tests `RegisterDto` (mot de passe court, email invalide/vide/null)
- [x] 3 tests `@Query('query')` (trop long, vide, limite)
- [x] 3 tests `CreateAnnotationDto` (content trop long, vide, limite)
- [x] 2 tests `CreateTextShareDto` (content trop long, null)
- **Statut** : ✅ Fait — `validation.security.spec.ts`

### 7.3 Tests de session et tokens (10 tests)

- [x] 2 tests token expire (HTTP 401 + JwtService rejection)
- [x] 3 tests hashage refresh token (SHA-256, deterministe, unique)
- [x] 2 tests rotation refresh token (ancien invalide, nouveau actif)
- [x] 3 tests revocation session (unitaire, bulk, isolation par user)
- **Statut** : ✅ Fait — `session.security.spec.ts`

---

## Phase 8 — Documentation securite pour ISO 27001 (docs)

> Objectif : Produire les documents preparatoires pour une future certification ISO 27001.
> Claude Code peut rediger les templates, pas faire l'audit formel.

### 8.1 Politique de securite de l'information (`conformite/securite/politique-securite.md`)

- [x] Objectifs CIA, perimetre, principes directeurs
- [x] Classification des donnees (4 niveaux)
- [x] Gestion des acces (RBAC, JWT, rate limiting)
- [x] Politique mots de passe, roles et responsabilites
- **Statut** : ✅ Fait (placeholders [A REMPLIR] pour infos orga)

### 8.2 Cartographie des flux de donnees (`conformite/securite/flux-donnees.md`)

- [x] Schema ASCII art complet de l'architecture
- [x] 7 flux detailles (protocole, chiffrement, donnees)
- [x] Points de chiffrement (HTTPS, argon2id, SHA-256, TLS)
- **Statut** : ✅ Fait

### 8.3 Matrice des risques (`conformite/securite/matrice-risques.md`)

- [x] 10 risques evalues (probabilite x impact)
- [x] Mesures existantes et planifiees
- [x] Plan d'action prioritaire (7 actions)
- **Statut** : ✅ Fait

### 8.4 Procedure de gestion des incidents (`conformite/securite/gestion-incidents.md`)

- [x] 3 niveaux de severite, matrice d'escalade
- [x] Processus en 7 phases
- [x] Obligations RGPD Art. 33 (CNIL 72h) et Art. 34
- [x] Template de rapport d'incident
- **Statut** : ✅ Fait (placeholders [A REMPLIR] pour contacts)

---

## Resume de progression

| Phase       | Description                              | Statut                                       | Prerequis     | Claude Code seul ?                 |
| ----------- | ---------------------------------------- | -------------------------------------------- | ------------- | ---------------------------------- |
| **Phase 1** | Documentation RGPD et legale             | 🔄 Redige, placeholders a remplir            | Infos societe | ⚠️ ~80% (infos societe manquantes) |
| **Phase 2** | Pages legales frontend                   | ✅ Fait (3 pages + routes + i18n + footer)   | Phase 1       | ✅ 100%                            |
| **Phase 3** | Endpoints RGPD backend + page frontend   | ✅ Fait (export, suppression, page settings) | Phase 1       | ✅ 100%                            |
| **Phase 4** | Audit accessibilite RGAA/WCAG            | ✅ Corrige (audit runtime recommande)        | Aucun         | ✅ 100%                            |
| **Phase 5** | Audit et hardening securite backend      | ✅ Corrige (sauf scan CVE)                   | Aucun         | ✅ 100%                            |
| **Phase 6** | Audit et hardening securite frontend     | ✅ Corrige (sauf scan npm audit)             | Aucun         | ✅ 100%                            |
| **Phase 7** | Tests de securite automatises            | ✅ Fait (45 tests)                           | Phases 5-6    | ✅ 100%                            |
| **Phase 8** | Documentation securite (prep. ISO 27001) | ✅ Fait (4 docs, placeholders orga)          | Phases 5-6    | ⚠️ ~85% (orga manquante)           |

---

## Ce qui necessite un humain / prestataire externe

| Tache                                   | Pourquoi Claude Code ne peut pas              |
| --------------------------------------- | --------------------------------------------- |
| Validation juridique des CGU            | Necessite un avocat                           |
| Audit ISO 27001 formel                  | Necessite un organisme COFRAC                 |
| Certification Qualiopi                  | Necessite un organisme certificateur          |
| Pentest externe                         | Necessite un prestataire de securite qualifie |
| Certification HDS / SecNumCloud / SOC 2 | Processus d'audit lourds                      |
| Nomination DPO                          | Decision organisationnelle                    |
| Definition des durees de conservation   | Decision business / juridique                 |

---

## Ordre recommande d'execution

1. **Phases 5-6** (audit securite) : aucun prerequis, impact direct sur la qualite du code
2. **Phase 4** (accessibilite) : aucun prerequis, exige par les clients publics
3. **Phase 7** (tests securite) : apres les corrections des phases 5-6
4. **Phase 2** (pages frontend legales) : le contenu Phase 1 existe deja avec placeholders
5. **Phase 3** (endpoints RGPD) : export donnees + suppression compte
6. **Phase 8** (docs securite ISO 27001) : apres avoir un code securise a documenter

_Derniere mise a jour : 2026-04-14_
