# Le stock des pièces affiliées et la question « As-tu acheté cette pièce ? »

Demandé le 03/12/2026.

## Le stock

Chaque matin, la tâche « Vérifier le stock des pièces affiliées » (`.github/workflows/stock-affiliation.yml`) relit le flux produit Awin de MacAlyster.

- **Rapprochement** : le lien d'affiliation de chaque pièce porte la variante exacte (`?variant=`), qui est aussi le numéro de la ligne du flux.
- **Pièce épuisée ou retirée du site** : `affiliation_disponible` passe à `false`, et l'app masque « Acheter » et le tag « Lien partenaire ». La pièce reste dans les capsules et les tenues.
- **Pièce de nouveau en stock** : la valeur repasse à `true`, et le bouton revient.
- **Le lien d'affiliation n'est jamais modifié.**
- **Sécurité** : si le flux téléchargé compte moins de 100 variantes lisibles, il est tenu pour incomplet et rien n'est écrit.
- **Rapport** : le résumé de chaque exécution, dans GitHub Actions, liste les pièces, leur état et ce qui a changé.

### Plusieurs partenaires (09/12/2026)

Un flux par partenaire, une étape par flux dans la tâche du matin ; une étape qui échoue n'empêche pas l'autre.

| Partenaire | Identifiant Awin | Secret GitHub | Reconnaissance d'une pièce |
| --- | --- | --- | --- |
| Mac Alyster | 116483 | `AWIN_FLUX_MACALYSTER` | la variante (`?variant=`, boutique Shopify) |
| Street One | 13254 | `AWIN_FLUX_STREETONE` | le produit Awin (`pclick.php?p=`), sinon la page produit (`ued` d'un lien profond, comparée à `merchant_deep_link`) |

Seules les pièces dont le lien porte l'identifiant du partenaire sont vérifiées par son flux. Une page produit vue plusieurs fois
(tailles, couleurs) est en stock dès qu'une de ses lignes l'est. Le nom de la marque affiché dans l'app vient de
`src/lib/marquesPartenaires.ts` : un nouveau partenaire, c'est une ligne là, une étape dans `.github/workflows/stock-affiliation.yml`
et un secret.

Colonnes du flux Street One (Create-a-Feed, format CSV) : `aw_product_id`, `merchant_deep_link`, `aw_deep_link`, `in_stock`,
`merchant_image_url`, `product_name`, `search_price`, `colour`, `merchant_category`.

### Mise en place

1. **Migration** : exécuter `supabase/migrations/0072_stock_affiliation.sql`. Elle ajoute deux colonnes, sans toucher aux données.
2. **Adresse du flux** : dans Awin, Toolbox → Create-a-Feed, annonceur MacAlyster, format CSV. Copier l'adresse de téléchargement du flux. Elle contient la clé Awin : c'est un secret.
3. **Secret GitHub** : Settings → Secrets and variables → Actions → New repository secret, nom `AWIN_FLUX_MACALYSTER`, valeur l'adresse du flux.
4. **Premier essai** : Actions → « Vérifier le stock des pièces affiliées » → Run workflow, avec « Écrire » à `non` pour lire le rapport sans rien écrire.

Sans le secret, la tâche affiche un avertissement et ne fait rien. Avant la migration, elle s'arrête en disant qu'elle manque. Dans les deux cas, l'app affiche « Acheter » comme avant.

## La photo du partenaire, détourée (06/12/2026)

Demandé : « on affiche de façon détourée les visuels du partenaire, mais s'il n'y a plus de stock pour une pièce on revient sur le visuel précédent ».

- **Source** : la même tâche du matin lit la photo de chaque pièce dans le flux (`image_link` au format Google, sinon les colonnes du format Awin classique). Le rapport dit quelles colonnes de photo le flux contient.
- **Détourage** : la fonction `visuel-partenaire` télécharge la photo, la détoure avec Photoroom (la clé `PHOTOROOM_API_KEY` du détourage du dressing), la range dans `catalog-images/affilie/{id}-{empreinte}.webp` et la rattache à la pièce (`affiliate_image_url`). Réservée à la clé privilégiée.
- **Une seule fois par photo** : l'empreinte de l'adresse de la photo est dans le nom du fichier ; la photo n'est détourée de nouveau que si le partenaire en change.
- **Stock** : l'app montre la photo du partenaire tant que la pièce est en stock. Épuisée, elle reprend son visuel généré (`url_image`, jamais modifié) ; de retour en stock, la photo du partenaire revient.
- **Échec** : un détourage qui échoue est signalé dans le rapport ; la pièce garde son visuel généré.

## « As-tu acheté cette pièce ? »

Après un clic sur « Acheter », la question revient **deux jours plus tard** (06/12/2026), à l'ouverture de l'app, avec la photo de la pièce sur laquelle la personne a cliqué (`rappelsAchat.ts`).

- **Oui** : le formulaire d'ajout s'ouvre, prérempli avec la pièce. Une fois enregistrée, la pièce rejoint le dressing, et l'app revient au Dressing.
- **Non, pas encore** : la réponse est notée sur l'appareil (`reponsesAchat.ts`), et l'app confirme « C'est noté ».
- **Fermer sans répondre** : aucune réponse n'est notée, et le rappel est retiré.

Les réponses ne servent à rien d'autre aujourd'hui : aucune règle de l'app n'en dépend.
