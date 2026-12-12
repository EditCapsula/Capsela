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

## Associations 6 à 8 (11/12/2026, validées par la propriétaire)

6. Ballerines ou escarpins avec un pantalon (femme) : chaussettes fines (lurex ou paillettes en soirée).
7. Bottines avec une jupe ou une robe : laine côtelée.
8. Bottines avec une jupe ou une robe : chaussettes originales (créatif).

Mesure dans la même exécution (levier `chaussettesSansAssociations`) : sans chaussettes, associations 1 à 5, chacune des
associations 6 à 8 seule en plus, les huit. Tenues avec chaussettes sur 1920 :

| Saison | 1–5 | +6 | +7 | +8 | 1–8 |
|---|---|---|---|---|---|
| Hiver | 23 | 70 | 49 | 34 | 91 |
| Automne | 8 | 53 | 49 | 28 | 90 |
| Printemps | 76 | 75 | 71 | 80 | 82 |

- **DÉMONTRÉ** : aucune tenue complète perdue, dans aucun bras ni aucune saison.
- **DÉMONTRÉ** (hiver, automne) : les tenues femme en reçoivent désormais — minimaliste, casual chic, classique chic, romantique
  (fines noires + ballerines ou escarpins), bohème (laine côtelée + bottines), créatif (rayures ou motif graphique + bottines).
  Streetwear, preppy et glamour femme n'en reçoivent pas : leurs capsules n'ont pas les chaussures concernées.
- **DÉMONTRÉ** (printemps) : rien ne change côté femme — les chaussettes femme sont surtout d'automne et d'hiver ;
  l'écart printemps vient du tirage aléatoire des tenues homme.
- Écart antérieur, sans lien : au printemps, la créative femme n'obtient aucune tenue complète.

## Jamais avec des collants (12/12/2026)

Signalé : un look des fêtes avec une jupe, des collants et des chaussettes à rayures. Les collants arrivent avant les chaussettes (R-B19,
par le froid) ; `chaussettesAssociees` ne propose plus de chaussettes quand la tenue en porte déjà : la jambe et le pied sont couverts.
