# Météo : prévisions (MET Norway) et climatologie (NASA POWER)

**22/12/2026 — changement de fournisseur.** De 09/2026 au 22/12/2026, la fonction Edge `weather` interrogeait **Open-Meteo** (16 jours de prévision, archives pour la climatologie, recherche de ville). Son offre gratuite est réservée à un usage non commercial, et ses conditions classent comme commerciale une app qui vend des abonnements ou affiche de la publicité. Arbitré le 22/12/2026 par la propriétaire : passer à des services gratuits en usage commercial plutôt que de payer l'offre d'Open-Meteo.

| Besoin | Service | Remarques |
| --- | --- | --- |
| Prévision (`mode=forecast`) | **MET Norway**, Locationforecast 2.0 `complete` | Gratuit, usage commercial permis, licence CC BY 4.0. User-Agent qui nomme l'app obligatoire (`Capsela/2.8 +https://www.capsela.app`), coordonnées arrondies à 2 décimales (environ 1 km ; le service en accepte 4 au plus). |
| Fuseau du lieu | **OpenWeather**, `/data/2.5/weather` (champ `timezone`) | MET Norway donne ses heures en UTC sans fuseau. Demandé en même temps que la prévision. |
| Ville cherchée par son nom (prévision sans coordonnées) | **OpenWeather**, `/geo/1.0/direct` | Comme `mode=geo`, même clé. |
| Températures habituelles (`mode=climate`) | **NASA POWER**, `temporal/daily/point` | Données publiques, à citer. Mêmes calculs qu'avant : cinq années précédentes, ± 3 jours, moyennes des minimales et maximales, part des jours à 1 mm de pluie ou plus. |
| Météo du jour, recherche de ville, repli de la prévision | **OpenWeather** | Inchangé. |

**Horizon.** `HORIZON_PREVISION_JOURS = 8` (`prevision.ts`) pour Planifier, Mon planning et la Valise. Mesuré le 22/12/2026 sur Paris, Bangkok, Bogota, Sydney et Mumbai : la prévision va de l'heure en cours à environ 9 jours et demi, un point par heure sur les ~2,5 premiers jours puis un toutes les 6 h. J+8 a toujours les quatre points de sa journée, J+9 seulement un à trois. La feuille « Prévisions » montre aujourd'hui et les 8 jours suivants. L'Accueil et Tenue gardent leur navigation sur 4 jours (`JOUR_MAX`, `jourConsulte.ts`). `joursCouverts` reste la source de vérité du dernier jour réellement rendu.

**Ce qui a disparu avec Open-Meteo.** Le risque de pluie en % et l'indice UV du jour (champ `jours` de la réponse, 04/12/2026). MET Norway ne donne la probabilité de pluie que dans les pays nordiques, et l'UV seulement « par ciel clair » sur les premiers jours : ni l'un ni l'autre n'est renvoyé. Le client le prévoit déjà : la feuille des prévisions et la météo de la valise n'affichent rien, et le rappel « Risque de pluie » ou « Indice UV » de la valise ne s'écrit plus. Le temps prévu (« Pluvieux », « Pluie légère »…) reste lu par le moteur et par la valise.

**Au-delà de l'horizon.** `mode=climate` : les températures **habituelles** du lieu à la date. L'écran dit « Températures habituelles à cette date » et ne les présente jamais comme une prévision. Le moteur reçoit la moyenne (`meteoPourLaDate`) ; sans climatologie (démo, réseau, fonction non redéployée), il retombe sur la température habituelle de la saison.

**Compatibilité.** Les formes de réponse ne changent pas : `{ city, country, timezone, slots }` pour la prévision, `{ climat }` pour la climatologie. Le client ne suppose aucun pas entre deux points (`slots`). Si MET Norway ou le fuseau échouent, la branche OpenWeather d'origine répond (5 jours).

**Cache.** Prévision : 10 minutes par point (latitude et longitude arrondies à 0,01). Climatologie : pour la session, par point et par jour de l'année.

**Déploiement.** La fonction Edge `weather` se redéploie à chaque merge sur `main`. Le client et la fonction peuvent être déployés dans n'importe quel ordre : au-delà de ce que la prévision couvre, le client passe aux températures habituelles.

**Crédits.** CC BY 4.0 demande de nommer la source : « Données météo : MET Norway et OpenWeather » sous la feuille des prévisions, et MET Norway, NASA POWER et OpenWeather dans les Mentions légales.
