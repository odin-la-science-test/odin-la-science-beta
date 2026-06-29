-- Nullifier les deviceFingerprint existants suite au changement d'algorithme.
-- Ancien algo : SHA256(UA + "|" + IP complète) — cassait les sessions IPv6 (Privacy Extensions RFC 4941).
-- Nouvel algo : SHA256(UA + "|" + préfixe /64) — stable pour les réseaux IPv6 avec rotation d'adresse.
-- Les sessions existantes perdent leur binding fingerprint mais restent valides ;
-- le fingerprint /64 sera recalculé et stocké au prochain refresh.
UPDATE user_sessions SET "deviceFingerprint" = NULL;
