# Database Design — SQL : révision exam (requêtes)

Fiche de révision pour l'**exam sur les requêtes SQL**. Elle reprend **tout
le SQL du cours** : **Lectures 17-18** (Week 11 : DDL, constraints, INSERT,
UPDATE, DELETE) et **Lecture 19** (Week 12 : SELECT, WHERE, LIKE, ORDER BY).
Elle ajoute le lien avec l'**algèbre relationnelle** (Weeks 9-10) et une
méthode pour **traduire un énoncé en requête**. Tous les résultats ci-dessous
ont été **vérifiés en exécutant les requêtes**.

> **En bref.** `SELECT [DISTINCT] colonnes FROM table [WHERE condition]
> [ORDER BY colonne [DESC]];`. On **écrit** dans cet ordre ; le SGBD
> **exécute** FROM → WHERE → SELECT → ORDER BY. **WHERE** : `= <> > < >= <=`,
> `BETWEEN a AND b` (**inclusif**), `IN (…)`, `LIKE` (`%` = 0..n caractères,
> `_` = 1), `IS NULL`, `AND` (**prioritaire**), `OR`, `NOT`. Les **textes**
> sont **entre apostrophes**. **UPDATE / DELETE sans WHERE** = **toute** la
> table.

---

## 1. Les tables d'entraînement

Une mini-table **film** inspirée de **sakila** (la base des slides), et les
tables **department / employee** de l'« ACTIVITY » de la Lecture 18 (une
colonne **address** a été ajoutée, comme dans l'exemple DISTINCT de la
Lecture 19).

```diagram
{
  "title": "film (10 lignes) : la table de travail pour les exemples et les exercices.",
  "nodes": [
    { "id": "f", "x": 300, "y": 30, "shape": "table", "size": 11, "label": "film", "rows": [["film_id","title","rating","rental_rate","length","replacement_cost"],["1","ACADEMY DINOSAUR","PG","0.99","86","20.99"],["2","ACE GOLDFINGER","G","4.99","48","12.99"],["3","ADAPTATION HOLES","NC-17","2.99","50","18.99"],["4","BEAST HUNCHBACK","R","4.99","89","22.99"],["5","CHAMBER ITALIAN","NC-17","4.99","117","14.99"],["6","GOLD RIVER","R","4.99","154","21.99"],["7","JUMANJI BLADE","G","2.99","121","13.99"],["8","RIVER OUTLAW","PG-13","0.99","149","29.99"],["9","BREAKFAST GOLDFINGER","G","4.99","123","18.99"],["10","ROCKY WAR","PG-13","4.99","145","17.99"]], "cols": [55,160,55,80,55,120] }
  ],
  "edges": []
}
```

```diagram
{
  "title": "department et employee. Mei (E04) n'a PAS de département (NULL) ; Sales (4) n'a aucun employé.",
  "nodes": [
    { "id": "d", "x": 110, "y": 30, "shape": "table", "size": 11, "label": "department", "rows": [["dept_id","dept_name"],["1","IT"],["2","HR"],["3","Finance"],["4","Sales"]], "mark": [4], "cols": [60,80] },
    { "id": "e", "x": 450, "y": 30, "shape": "table", "size": 11, "label": "employee", "rows": [["emp_id","emp_name","address","salary","dept_id"],["E01","Ali","CHERAS","4500","1"],["E02","Siti","BANGI","3500","2"],["E03","Ravi","BANGI","6000","1"],["E04","Mei","AMPANG","3500","NULL"],["E05","John","KAJANG","5200","3"],["E06","Nora","BANGI","4000","2"]], "mark": [4], "cols": [55,75,75,55,60] }
  ],
  "edges": [ { "from": "e", "to": "d", "label": "dept_id (FK)" } ]
}
```

## 2. Méthode : de l'énoncé à la requête

```flowchart
{
  "title": "5 questions à se poser, dans l'ordre où on écrit la requête.",
  "nodes": [
    { "id": "s", "kind": "start", "label": "Énoncé" },
    { "id": "a", "kind": "process", "label": "1. Quelles COLONNES afficher ?\n→ SELECT col1, col2  (« all details » → *)" },
    { "id": "b", "kind": "process", "label": "2. Dans quelle TABLE ?\n→ FROM table" },
    { "id": "c", "kind": "process", "label": "3. Quelles LIGNES ? (condition)\n→ WHERE …" },
    { "id": "d", "kind": "process", "label": "4. « different / unique » ?\n→ SELECT DISTINCT" },
    { "id": "e", "kind": "process", "label": "5. « sorted / order » ?\n→ ORDER BY col [DESC]" },
    { "id": "f", "kind": "end", "label": "Terminer par ;" }
  ],
  "edges": [ { "from": "s", "to": "a" }, { "from": "a", "to": "b" }, { "from": "b", "to": "c" }, { "from": "c", "to": "d" }, { "from": "d", "to": "e" }, { "from": "e", "to": "f" } ]
}
```

### Dictionnaire énoncé → SQL

| L'énoncé dit… | On écrit |
|---|---|
| *display all details / all columns* | `SELECT *` |
| *different / distinct / unique values* | `SELECT DISTINCT col` |
| *annual salary* (salaire mensuel) | `salary * 12` (+ `AS annual_salary`) |
| *named / labelled “new rate”* | `AS 'new rate'` |
| *equal to / is* | `= 'texte'` ou `= 3000` |
| *not / other than* | `<>` (ou `!=`), `NOT IN (…)` |
| *more than / less than / at least / at most* | `>` / `<` / `>=` / `<=` |
| *between X and Y* (bornes comprises) | `BETWEEN X AND Y` |
| *either A, B or C / one of* | `IN ('A', 'B', 'C')` |
| *starts with J* | `LIKE 'J%'` |
| *ends with A* | `LIKE '%A'` |
| *contains GOLD / has GOLD in it* | `LIKE '%GOLD%'` |
| *second letter is C* | `LIKE '_C%'` |
| *exactly 4 characters* | `LIKE '____'` |
| *has no value / unknown / missing* | `IS NULL` |
| *has a value* | `IS NOT NULL` |
| *and* (les deux) / *or* (l'un des deux) | `AND` / `OR` (+ parenthèses !) |
| *alphabetical / ascending / lowest first* | `ORDER BY col` (ASC par défaut) |
| *reverse / descending / highest first* | `ORDER BY col DESC` |

## 3. 20 requêtes corrigées (avec leur résultat)

| # | Énoncé | Requête | Résultat sur les tables |
|---|---|---|---|
| 1 | toutes les classifications, **sans doublon** | `SELECT DISTINCT rating FROM film;` | PG, G, NC-17, R, PG-13 (**5** lignes) |
| 2 | adresses distinctes des employés | `SELECT DISTINCT address FROM employee;` | CHERAS, BANGI, AMPANG, KAJANG |
| 3 | films **PG, G ou PG-13** | `SELECT title FROM film WHERE rating IN ('PG', 'G', 'PG-13');` | 6 films : ACADEMY DINOSAUR, ACE GOLDFINGER, JUMANJI BLADE, RIVER OUTLAW, BREAKFAST GOLDFINGER, ROCKY WAR |
| 4 | films **sauf G et PG** | `SELECT title FROM film WHERE rating NOT IN ('G', 'PG');` | 6 films (les NC-17, R, PG-13) |
| 5 | rental rate **< 3.00** | `SELECT title, rental_rate FROM film WHERE rental_rate < 3.00;` | ACADEMY DINOSAUR 0.99, ADAPTATION HOLES 2.99, JUMANJI BLADE 2.99, RIVER OUTLAW 0.99 |
| 6 | replacement cost **entre 10 et 20** | `SELECT title FROM film WHERE replacement_cost BETWEEN 10.00 AND 20.00;` | 6 films : ACE GOLDFINGER, ADAPTATION HOLES, CHAMBER ITALIAN, JUMANJI BLADE, BREAKFAST GOLDFINGER, ROCKY WAR |
| 7 | **GOLD** dans le titre et **length < 100** | `SELECT title, length FROM film WHERE title LIKE '%GOLD%' AND length < 100;` | **ACE GOLDFINGER 48** (seul) |
| 8 | titres qui **commencent par A** | `SELECT title FROM film WHERE title LIKE 'A%';` | ACADEMY DINOSAUR, ACE GOLDFINGER, ADAPTATION HOLES |
| 9 | titres qui **finissent par R** | `SELECT title FROM film WHERE title LIKE '%R';` | ACADEMY DINOSAUR, ACE GOLDFINGER, GOLD RIVER, BREAKFAST GOLDFINGER, ROCKY WAR |
| 10 | **2e lettre C** | `SELECT title FROM film WHERE title LIKE '_C%';` | ACADEMY DINOSAUR, ACE GOLDFINGER |
| 11 | **3e lettre A** | `SELECT title FROM film WHERE title LIKE '__A%';` | ACADEMY DINOSAUR, ADAPTATION HOLES, BEAST HUNCHBACK, CHAMBER ITALIAN |
| 12 | commence par R **et** rate 4.99 | `… WHERE title LIKE 'R%' AND rental_rate = 4.99;` | ROCKY WAR |
| 13 | commence par R **ou** rate 0.99 | `… WHERE title LIKE 'R%' OR rental_rate = 0.99;` | ACADEMY DINOSAUR, RIVER OUTLAW, ROCKY WAR |
| 14 | films **G ou PG** de **plus de 100 min** | `… WHERE (rating = 'G' OR rating = 'PG') AND length > 100;` | JUMANJI BLADE, BREAKFAST GOLDFINGER |
| 15 | la même **sans parenthèses** (piège) | `… WHERE rating = 'G' OR rating = 'PG' AND length > 100;` | **+ ACE GOLDFINGER** (48 min !) : AND passe avant OR |
| 16 | films **triés par durée** | `SELECT title, length FROM film ORDER BY length;` | ACE GOLDFINGER 48 … GOLD RIVER 154 |
| 17 | employés du **plus payé au moins payé**, puis par nom | `SELECT emp_name, salary FROM employee ORDER BY salary DESC, emp_name;` | Ravi 6000, John 5200, Ali 4500, Nora 4000, **Mei 3500, Siti 3500** |
| 18 | salaire **entre 3500 et 4500** | `SELECT emp_name FROM employee WHERE salary BETWEEN 3500 AND 4500;` | Ali, Siti, Mei, Nora (**bornes incluses**) |
| 19 | employés **sans département** | `SELECT emp_name FROM employee WHERE dept_id IS NULL;` | Mei (avec `= NULL` : **aucune** ligne) |
| 20 | **salaire annuel** des employés de BANGI | `SELECT emp_name, salary * 12 AS annual FROM employee WHERE address = 'BANGI';` | Siti 42000, Ravi 72000, Nora 48000 |

**Calculs** : pour rental_rate = 0.99, `rental_rate + 10 * 12` = **120.99**
(× d'abord) et `(rental_rate + 10) * 12` = **131.88**.

## 4. DDL et DML en une page (Week 11)

```sql
-- Structure (DDL : auto-commit)
CREATE DATABASE mydb;   USE mydb;
CREATE TABLE department (
  dept_id   int(3) PRIMARY KEY,
  dept_name varchar(20) UNIQUE
);
CREATE TABLE employee (
  emp_id    VARCHAR(5) PRIMARY KEY,
  emp_name  VARCHAR(15) NOT NULL,
  entrydate TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  salary    DECIMAL(7,0) DEFAULT 3500.00 CHECK (salary >= 0),
  dept_id   int(3),
  FOREIGN KEY (dept_id) REFERENCES department (dept_id)
);
CREATE TABLE staff AS SELECT emp_id, emp_name FROM employee;   -- copie
DESC employee;                                     -- structure
ALTER TABLE staff RENAME TO team;                  -- renommer la table
ALTER TABLE team ADD email varchar(50);            -- ajouter une colonne
ALTER TABLE team ADD (city varchar(45), tel varchar(15));
ALTER TABLE team MODIFY email varchar(100) NOT NULL;   -- changer le type
ALTER TABLE team CHANGE email email_address varchar(100); -- renommer la colonne
ALTER TABLE team DROP COLUMN city;                 -- supprimer la colonne
DROP TABLE team;                                   -- supprimer la table

-- Données (DML)
INSERT INTO department VALUES (1, 'IT');
INSERT INTO employee (emp_id, emp_name, dept_id) VALUES ('E07', 'Ana', 1);
UPDATE employee SET salary = 4800, dept_id = 2 WHERE emp_id = 'E07';
DELETE FROM employee WHERE emp_id = 'E07';
TRUNCATE TABLE employee;                           -- DDL : vide tout, pas de WHERE
```

| Question type | Réponse |
|---|---|
| Que vaut salary pour 'E07' juste après l'INSERT ? | **3500** (DEFAULT) ; entrydate = maintenant |
| `INSERT INTO employee (emp_id) VALUES ('E08');` | **refusé** : emp_name est **NOT NULL** |
| `INSERT … VALUES ('E09', 'Bo', NOW(), 4000, 9);` | **refusé** : dept_id 9 n'existe pas (**FOREIGN KEY**) |
| `INSERT … VALUES ('E01', …)` alors que E01 existe | **refusé** : **PRIMARY KEY** dupliquée |
| `INSERT INTO department VALUES (5, 'IT');` | **refusé** : dept_name est **UNIQUE** |
| `UPDATE employee SET salary = 0;` | **toutes** les lignes passent à 0 (pas de WHERE) |
| DELETE vs TRUNCATE vs DROP | lignes choisies (DML) / toutes les lignes, table vide (DDL) / la table disparaît (DDL) |

## 5. Algèbre relationnelle ↔ SQL

| Algèbre | SQL | Exemple |
|---|---|---|
| **σ<sub>cond</sub>(R)** | `SELECT * FROM R WHERE cond` | σ<sub>rating='G'</sub>(film) |
| **∏<sub>a, b</sub>(R)** | `SELECT DISTINCT a, b FROM R` | ∏<sub>rating</sub>(film) : 5 lignes |
| **∏<sub>a</sub>(σ<sub>c</sub>(R))** | `SELECT DISTINCT a FROM R WHERE c` | |
| **ρ<sub>x</sub>(R)**, ρ<sub>new/old</sub> | `FROM R AS x`, `col AS new` | |
| **R ∪ S** / **R ∩ S** / **R − S** | `UNION` / `INTERSECT` / `EXCEPT` | |
| **R × S** | `SELECT * FROM R, S` (ou `CROSS JOIN`) | 10 × 4 = 40 lignes |
| **R ⋈ S** | `NATURAL JOIN` ou `JOIN … ON R.a = S.a` | |
| **R ⟕ S** / ⟖ / ⟗ | `LEFT JOIN` / `RIGHT JOIN` / `FULL OUTER JOIN` | |
| **𝒢<sub>sum(a)</sub>(R)** | `SELECT SUM(a) FROM R` | |

> **Différence majeure :** une relation de l'algèbre est un **ensemble**
> (pas de doublons) ; un résultat SQL **garde les doublons** sauf avec
> **DISTINCT**. ∏ correspond donc à **SELECT DISTINCT**.

## 6. Pour aller plus loin (pas encore dans les slides SQL)

Ces notions prolongent les **aggregate functions 𝒢** et les **joins** de la
Week 10. Elles ne sont **pas encore** dans les Lectures 17-19, mais
tombent souvent dans un exam de requêtes.

| Requête | Résultat |
|---|---|
| `SELECT COUNT(*), COUNT(dept_id), SUM(salary), AVG(salary), MAX(salary), MIN(salary) FROM employee;` | 6, **5** (COUNT(col) ignore les NULL), 26700, 4450, 6000, 3500 |
| `SELECT dept_id, COUNT(*) FROM employee GROUP BY dept_id;` | NULL → 1, 1 → 2, 2 → 2, 3 → 1 |
| `SELECT dept_id, COUNT(*) FROM employee GROUP BY dept_id HAVING COUNT(*) >= 2;` | 1 → 2, 2 → 2 (**HAVING** filtre les **groupes**, WHERE les **lignes**) |
| `SELECT e.emp_name, d.dept_name FROM employee e JOIN department d ON e.dept_id = d.dept_id;` | 5 lignes : **Mei disparaît** (pas de département) |
| `SELECT e.emp_name, d.dept_name FROM employee e LEFT JOIN department d ON e.dept_id = d.dept_id;` | 6 lignes : **Mei, NULL** |
| `SELECT emp_name FROM employee WHERE salary > (SELECT AVG(salary) FROM employee);` | Ali, Ravi, John (au-dessus de **4450**) |

Ordre complet des clauses : **SELECT → FROM → WHERE → GROUP BY → HAVING →
ORDER BY**.

---

## Pièges d'exam (checklist)

- [ ] `SELECT … FROM …` ; ORDER BY **en dernier** ; `;` à la fin.
- [ ] **'Texte'** et **'dates'** entre apostrophes, **nombres** sans.
- [ ] « contient » `'%X%'` ≠ « commence par » `'X%'` ≠ « finit par » `'%X'`.
- [ ] `_` = **un** caractère exactement ; `%` = **zéro** ou plusieurs.
- [ ] **BETWEEN inclusif**, petite borne d'abord.
- [ ] **AND avant OR** → parenthèses autour des OR.
- [ ] **IS NULL**, jamais `= NULL`.
- [ ] **DISTINCT** pour « different / unique ».
- [ ] `ORDER BY` : ASC par défaut, **DESC** après la colonne ; `ORDER BY 2`
  = 2e colonne du SELECT.
- [ ] `*` et `/` avant `+` et `−`.
- [ ] UPDATE : `SET a = 1, b = 2` (**virgule**) ; **WHERE** sinon tout
  change.
- [ ] DELETE (DML, WHERE) / TRUNCATE (DDL, tout) / DROP (la table).
- [ ] PK = NOT NULL + UNIQUE ; FK → la valeur doit **exister** dans la table
  parent ; créer le **parent d'abord**.
- [ ] MODIFY (type) / CHANGE (renommer) / RENAME TO (table) / DROP COLUMN.
