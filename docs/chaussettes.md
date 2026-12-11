# Les chaussettes de style (R-S41)

Arbitré le 11/12/2026 par la propriétaire : « il faut que ça apporte quelque chose au style » ; « pour le style créatif, on peut
avoir des chaussettes originales ». Treize pièces au catalogue (1457–1469, femme et homme), gelées jusqu'à validation des visuels.

## Ce que fait le code

- `estChaussettes` (`attributes.ts`) : un accessoire de type « Chaussettes hautes » (seul type permis par la base) ou nommé chaussette / mi-bas.
- La capsule (`capsule.ts`, `SelectionStrategy.chaussettes = "du_style"`) ajoute hors quota les chaussettes qui portent un style du profil, de saison.
- Le moteur (`logic.ts`) ne les tire jamais comme accessoire au hasard (sauf en sport) : il ne les pose que dans l'une des cinq
  associations de `chaussettesAssociees`, jamais au travail, en sport ni à la maison. Levier de mesure : `sansChaussettes`.
- L'édition fêtes ne les compte pas comme pièce forte.

## Mesure du 11/12/2026 (`scripts/chaussettes.audit.ts`, `SAISON_AUDIT`)

Avant / après dans la même exécution, catalogue complet (lu par pages de 1 000), 16 styles × 4 occasions × 30 tenues.

| Saison | Tenues complètes avant → après | Tenues avec chaussettes |
|---|---|---|
| Hiver | 1740 → 1740 / 1920 | 25 (homme streetwear, homme créatif) |
| Automne | 1830 → 1830 | 12 (homme streetwear) |
| Printemps | 1590 → 1590 | 69 (homme streetwear, homme créatif) |
| Été | 1830 → 1830 | 0 (aucune chaussette d'été au catalogue) |

- **DÉMONTRÉ** : les chaussettes ne retirent aucune tenue complète, dans aucune saison.
- **DÉMONTRÉ** : aucune tenue femme n'en reçoit. Les capsules femme contiennent leurs chaussettes (0 à 5 selon le style), mais leurs
  chaussures n'entrent dans aucune association : ni mules, ni sabots, ni mocassins ; en automne, la créative porte des bottes
  dans 40 tenues sur 40.
- **NON DÉMONTRÉ** : l'effet d'une association avec bottines, escarpins ou ballerines — non arbitrée.
