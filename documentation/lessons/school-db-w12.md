# Database Design — Week 12 · SQL 3 : SELECT, WHERE, LIKE, ORDER BY

**Cours** : **Lecture 19**, *Structured Query Language (SQL) – 3* : les
**requêtes** (**queries**). **SELECT … FROM**, **DISTINCT**, les **expressions
arithmétiques**, les **alias** (AS), **WHERE** avec les opérateurs de
comparaison, **BETWEEN … AND**, **IN / NOT IN**, **LIKE** (`%` et `_`),
**AND / OR**, puis **ORDER BY** (ASC, DESC, par position). Les exemples
utilisent la base d'exemple **sakila** de MySQL (`USE sakila;`), surtout la
table **film**.

> **En bref.** **Toute requête commence par SELECT** : `SELECT colonnes FROM
> table [WHERE condition] [ORDER BY colonne [DESC]];`. `*` = toutes les
> colonnes. Par défaut, SQL **garde les doublons** ; **DISTINCT** les
> supprime. **WHERE** filtre les **lignes** (=, <>, >, <, >=, <=, BETWEEN,
> IN, LIKE, IS NULL, AND, OR, NOT). **BETWEEN a AND b** est **inclusif**.
> **LIKE** : **`%`** = **zéro ou plusieurs** caractères, **`_`** = **un seul**
> caractère. **ORDER BY** trie en **ascendant par défaut** ; **DESC** inverse.
> Textes et dates **entre apostrophes**.

---

## 1. La structure d'une requête

```sql
SELECT    column_name(s)      -- 3. quelles colonnes afficher
FROM      table_name          -- 1. dans quelle table
WHERE     condition(s)        -- 2. quelles lignes garder
ORDER BY  column_name [DESC]; -- 4. dans quel ordre
```

```flowchart
{
  "title": "On ÉCRIT SELECT en premier, mais le SGBD l'EXÉCUTE dans cet ordre.",
  "nodes": [
    { "id": "f", "kind": "process", "label": "1. FROM film\n(prendre la table)" },
    { "id": "w", "kind": "process", "label": "2. WHERE rental_rate < 3\n(garder certaines lignes)" },
    { "id": "s", "kind": "process", "label": "3. SELECT title, rental_rate\n(garder certaines colonnes, calculs, alias)" },
    { "id": "d", "kind": "process", "label": "   DISTINCT\n(supprimer les doublons)" },
    { "id": "o", "kind": "process", "label": "4. ORDER BY rental_rate DESC\n(trier)" },
    { "id": "e", "kind": "end", "label": "Result set" }
  ],
  "edges": [ { "from": "f", "to": "w" }, { "from": "w", "to": "s" }, { "from": "s", "to": "d" }, { "from": "d", "to": "o" }, { "from": "o", "to": "e" } ]
}
```

- **SELECT, FROM, WHERE…** peuvent s'écrire en **minuscules** (SQL n'est pas
  sensible à la casse).
- Lien avec l'algèbre (W9) : **WHERE = σ**, **SELECT colonnes = ∏**.

## 2. SELECT : colonnes, *, DISTINCT

| Requête | Effet |
|---|---|
| `SELECT first_name, last_name FROM customer;` | **certaines** colonnes |
| `SELECT * FROM customer;` | **toutes** les colonnes : affiche la table entière |
| `SELECT address FROM employee;` | **toutes** les lignes, **doublons compris** |
| `SELECT DISTINCT address FROM employee;` | chaque valeur **une seule fois** |

```diagram
{
  "title": "Par défaut, SELECT garde les doublons (6 lignes). DISTINCT n'en garde qu'un de chaque (4 lignes).",
  "nodes": [
    { "id": "a", "x": 130, "y": 30, "shape": "table", "size": 11, "label": "SELECT address (6 lignes)", "rows": [["address"],["CHERAS"],["BANGI"],["BANGI"],["AMPANG"],["BANGI"],["KAJANG"]], "mark": [2,3,5], "cols": [110] },
    { "id": "b", "x": 470, "y": 30, "shape": "table", "size": 11, "label": "SELECT DISTINCT address (4)", "rows": [["address"],["CHERAS"],["BANGI"],["AMPANG"],["KAJANG"]], "cols": [190] }
  ],
  "edges": [ { "from": "a", "to": "b", "label": "DISTINCT" } ]
}
```

Exercice de la slide (sakila) : `SELECT rating FROM film;` affiche **1000**
lignes (une par film) ; `SELECT DISTINCT rating FROM film;` n'affiche que
les **5** classifications : **G, PG, PG-13, R, NC-17**.

## 3. Expressions arithmétiques et alias

Opérateurs : **+** (add), **−** (subtract), **\*** (multiply), **/**
(divide), sur des nombres et des dates. **Priorité habituelle** : `*` et `/`
**avant** `+` et `−` ; les **parenthèses** changent l'ordre.

| Requête (film, rental_rate = 0.99) | Calcul | Résultat |
|---|---|---|
| `SELECT film_id, rental_rate, rental_rate+10 FROM film;` | 0.99 + 10 | **10.99** |
| `SELECT film_id, rental_rate, rental_rate+10*12 FROM film;` | 0.99 + **120** | **120.99** |
| `SELECT film_id, rental_rate, (rental_rate+10)*12 FROM film;` | **10.99** × 12 | **131.88** |

Un **alias** renomme une colonne **dans le résultat** (pas dans la table) :

```sql
SELECT film_id, rental_rate, rental_rate+10 AS new_rate   FROM film;  -- AS + nom simple
SELECT film_id, rental_rate, rental_rate+10 'new rate'    FROM film;  -- AS facultatif
SELECT film_id, rental_rate, rental_rate+10 AS 'new rate' FROM film;  -- apostrophes si espace
```

> Sans alias, la colonne calculée s'appelle littéralement
> **`rental_rate+10`**. Un alias qui contient un **espace** doit être **entre
> apostrophes** (ou guillemets). Équivalent algèbre : **ρ**.

## 4. WHERE : filtrer les lignes

```sql
SELECT column_name(s) FROM table_name WHERE condition(s);
```

Une condition combine des **colonnes**, des **expressions**, des
**constantes** et un **opérateur**. Elle vaut **TRUE**, **FALSE** ou
**UNKNOWN** (quand un NULL est en jeu) ; seules les lignes **TRUE** sont
gardées.

| Opérateur | Sens | Exemple |
|---|---|---|
| **=** | égal | `WHERE customer_id = 1` |
| **<>** | différent (aussi `!=`) | `WHERE rating <> 'G'` |
| **>  <  >=  <=** | comparaisons | `WHERE customer_id <= 10` |
| **BETWEEN … AND …** | dans un intervalle **inclusif** | `WHERE replacement_cost BETWEEN 9.00 AND 12.00` |
| **LIKE** | correspond à un **motif** | `WHERE title LIKE 'J%'` |
| **IN (liste)** | égal à **une des** valeurs | `WHERE district IN ('California', 'Nagasaki')` |
| **IS NULL** | la valeur est **NULL** | `WHERE dept_id IS NULL` |
| **AND / OR / NOT** | combiner | `WHERE title LIKE 'R%' AND rental_rate = 2.99` |

- **Textes** et **dates** : **entre apostrophes** (`'JOHN'`,
  `'2006-02-15'`) ; **nombres** : **sans** (`3000`).
- `WHERE salary <= 3000`, `WHERE empname = 'JOHN'`.

### BETWEEN … AND … (inclusif)

```sql
SELECT film_id, title, replacement_cost FROM film
WHERE replacement_cost BETWEEN 9.00 AND 12.00;
-- = WHERE replacement_cost >= 9.00 AND replacement_cost <= 12.00
```

Les **deux bornes sont incluses**. Les valeurs peuvent être des **nombres**,
des **textes** ou des **dates**. La **plus petite borne d'abord** :
`BETWEEN 12 AND 9` ne renvoie **rien**.

### IN et NOT IN

```sql
SELECT address_id FROM address WHERE district IN ('California', 'Nagasaki');
-- équivaut à :
SELECT address_id FROM address WHERE district = 'California' OR district = 'Nagasaki';

SELECT title FROM film WHERE rating NOT IN ('PG');   -- tous sauf PG
```

IN **remplace plusieurs OR** et marche avec des **textes** comme avec des
**nombres**.

### LIKE : recherche par motif

| Joker | Signifie | Exemple | Trouve |
|---|---|---|---|
| **%** | **zéro ou plusieurs** caractères | `LIKE 'J%'` | titres qui **commencent** par J |
| | | `LIKE '%B%'` | titres qui **contiennent** B |
| | | `LIKE '%A'` | titres qui **finissent** par A |
| **_** | **exactement un** caractère | `LIKE '_C%'` | **2e** lettre = C |
| | | `LIKE '__A%'` | **3e** lettre = A |

```diagram
{
  "title": "LIKE '_C%' sur « ACE GOLDFINGER » : _ consomme exactement 1 caractère, puis C, puis % consomme tout le reste (même rien).",
  "nodes": [
    { "id": "t", "x": 360, "y": 40, "shape": "table", "size": 13, "label": "'ACE GOLDFINGER' LIKE '_C%' → TRUE", "rows": [["A","C","E"," ","G","O","L","D","F","I","N","G","E","R"],["_","C","%","%","%","%","%","%","%","%","%","%","%","%"]], "mark": [1], "cols": [34,34,34,34,34,34,34,34,34,34,34,34,34,34] }
  ],
  "edges": []
}
```

> **Pièges :**
> - sans joker, `LIKE 'GOLD'` équivaut à `= 'GOLD'` ;
> - `'%R'` = **finit** par R : ACADEMY DINOSAUR, GOLD RIVER et ROCKY WAR
>   sont trouvés (on regarde la **dernière** lettre du titre entier) ;
> - `'R%'` = **commence** par R : RIVER OUTLAW, ROCKY WAR ;
> - en MySQL, LIKE **ignore la casse** par défaut.

### AND, OR (et les parenthèses)

| Opérateur | Vrai si… |
|---|---|
| **AND** | **les deux** conditions sont vraies |
| **OR** | **au moins une** condition est vraie |

```sql
SELECT title, rental_rate FROM film WHERE title LIKE 'R%' AND rental_rate = 2.99;  -- les deux
SELECT title, rental_rate FROM film WHERE title LIKE 'R%' OR  rental_rate = 2.99;  -- l'une ou l'autre
```

> **AND est évalué avant OR.** `WHERE rating = 'G' OR rating = 'PG' AND length
> > 100` se lit `rating = 'G' OR (rating = 'PG' AND length > 100)` : tous les
> films G, même courts ! Pour « G ou PG, **et** plus de 100 min », il faut
> des **parenthèses** : `WHERE (rating = 'G' OR rating = 'PG') AND length >
> 100`.

### NULL

`= NULL` ne marche **jamais** (le résultat est UNKNOWN, aucune ligne) : on
écrit **`IS NULL`** / **`IS NOT NULL`**.

> **Erreur de la slide :** « EXISTS — Check whether an attribute has a
> value. Opposite of IS NULL ». C'est **IS NOT NULL** qui fait cela.
> **EXISTS** teste si une **sous-requête** renvoie au moins une ligne
> (semi-jointure ⋉).

## 5. ORDER BY : trier

```sql
SELECT Company, OrderNumber FROM Orders ORDER BY Company;       -- A → Z (ASC par défaut)
SELECT Company, OrderNumber FROM Orders ORDER BY Company DESC;  -- Z → A
SELECT Company, OrderNumber FROM Orders ORDER BY 2;             -- par la 2e colonne du SELECT
```

```diagram
{
  "title": "Table Orders triée de trois façons. ORDER BY 2 = la 2e colonne du SELECT (OrderNumber).",
  "nodes": [
    { "id": "o", "x": 110, "y": 30, "shape": "table", "size": 11, "label": "Orders", "rows": [["Company","OrderNumber"],["Sega","3412"],["ABC Shop","5678"],["W3Schools","6798"],["W3Schools","2312"]], "cols": [80,95] },
    { "id": "a", "x": 330, "y": 30, "shape": "table", "size": 11, "label": "ORDER BY Company", "rows": [["Company","OrderNumber"],["ABC Shop","5678"],["Sega","3412"],["W3Schools","2312"],["W3Schools","6798"]], "cols": [80,95] },
    { "id": "d", "x": 550, "y": 30, "shape": "table", "size": 11, "label": "ORDER BY Company DESC", "rows": [["Company","OrderNumber"],["W3Schools","6798"],["W3Schools","2312"],["Sega","3412"],["ABC Shop","5678"]], "cols": [80,95] },
    { "id": "n", "x": 770, "y": 30, "shape": "table", "size": 11, "label": "ORDER BY 2", "rows": [["Company","OrderNumber"],["W3Schools","2312"],["Sega","3412"],["ABC Shop","5678"],["W3Schools","6798"]], "cols": [80,95] }
  ],
  "edges": []
}
```

- **ASC** (ascendant) est la valeur **par défaut** ; **DESC** pour
  descendant, à mettre **après le nom de la colonne**.
- **Plusieurs critères** : `ORDER BY salary DESC, emp_name` (par salaire
  décroissant, puis par nom en cas d'égalité).
- **ORDER BY** est **toujours la dernière** clause.

> Dans les deux tris par Company, l'ordre des deux lignes **W3Schools** n'est
> pas garanti : SQL ne trie que sur la colonne demandée.

## 6. Corrigé de l'exercice (table film, sakila)

| # | Énoncé | Requête |
|---|---|---|
| 1 | films classés **PG, G ou PG-13** | `SELECT * FROM film WHERE rating IN ('PG', 'G', 'PG-13');` |
| 2 | **rental rate < 3.00** | `SELECT * FROM film WHERE rental_rate < 3.00;` |
| 3 | **replacement cost** entre **10.00 et 20.00** | `SELECT * FROM film WHERE replacement_cost BETWEEN 10.00 AND 20.00;` |
| 4 | **GOLD** dans le titre **et** durée **< 100** min ; afficher **title** et **length** | `SELECT title, length FROM film WHERE title LIKE '%GOLD%' AND length < 100;` |
| 5 | tous les films **triés par durée** | `SELECT * FROM film ORDER BY length;` |

> Le n° 1 s'écrit aussi `WHERE rating = 'PG' OR rating = 'G' OR rating =
> 'PG-13'`. Le n° 4 : « **has GOLD in its title** » = **contient** →
> `'%GOLD%'` (pas `'GOLD%'`, qui veut dire « commence par »).

> **Coquille de la slide :** `WHERE tile like 'J%'` → la colonne s'appelle
> **title**.

---

## Pièges d'exam

- Toute requête : **SELECT … FROM …** ; ORDER BY en **dernier**.
- SELECT garde les **doublons** ; **DISTINCT** les retire.
- `rental_rate+10*12` ≠ `(rental_rate+10)*12` : **\*** avant **+**.
- Alias avec espace → **entre apostrophes** ; AS est facultatif.
- **BETWEEN** est **inclusif** (les deux bornes) ; petite borne d'abord.
- **IN** = plusieurs OR ; **NOT IN** = aucun de la liste.
- **%** = 0 ou plusieurs caractères, **_** = exactement 1. « contient » =
  `'%X%'`, « commence par » = `'X%'`, « finit par » = `'%X'`.
- **AND avant OR** : mettre des **parenthèses**.
- **IS NULL**, jamais `= NULL`.
- **'texte'** entre apostrophes, **nombres** sans.
- ASC par défaut, **DESC** après la colonne ; `ORDER BY 2` = 2e colonne du
  SELECT.

## À retenir

```sql
SELECT [DISTINCT] col1, col2 * 12 AS alias
FROM   table
WHERE  col BETWEEN a AND b  AND  col2 IN ('x', 'y')  OR  col3 LIKE '_A%'
ORDER BY col1 DESC, 2;
```
