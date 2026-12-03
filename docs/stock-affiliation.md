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

### Mise en place

1. **Migration** : exécuter `supabase/migrations/0072_stock_affiliation.sql`. Elle ajoute deux colonnes, sans toucher aux données.
2. **Adresse du flux** : dans Awin, Toolbox → Create-a-Feed, annonceur MacAlyster, format CSV. Copier l'adresse de téléchargement du flux. Elle contient la clé Awin : c'est un secret.
3. **Secret GitHub** : Settings → Secrets and variables → Actions → New repository secret, nom `AWIN_FLUX_MACALYSTER`, valeur l'adresse du flux.
4. **Premier essai** : Actions → « Vérifier le stock des pièces affiliées » → Run workflow, avec « Écrire » à `non` pour lire le rapport sans rien écrire.

Sans le secret, la tâche affiche un avertissement et ne fait rien. Avant la migration, elle s'arrête en disant qu'elle manque. Dans les deux cas, l'app affiche « Acheter » comme avant.

## « As-tu acheté cette pièce ? »

Après un clic sur « Acheter », l'app pose la question quand on y revient : l'app a été quittée puis rouverte, ou, si elle ne l'a pas été, au bout d'une seconde et demie.

- **Oui** : le formulaire d'ajout s'ouvre, prérempli avec la pièce. Une fois enregistrée, la pièce rejoint le dressing, et l'app revient au Dressing.
- **Non, pas encore** : la réponse est notée sur l'appareil (`reponsesAchat.ts`), et l'app confirme « C'est noté ».
- **Fermer sans répondre** : rien n'est noté.

Les réponses ne servent à rien d'autre aujourd'hui : aucune règle de l'app n'en dépend.
