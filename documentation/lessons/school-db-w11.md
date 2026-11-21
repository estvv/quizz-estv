# Database Design — Week 11 · SQL 1 & 2 : DDL, Constraints, INSERT / UPDATE / DELETE

**Cours** : **Lecture 17**, *Structured Query Language (SQL) – 1* (créer une
base, une table, les **data types** et les **6 constraints**) et **Lecture
18**, *SQL – 2* (les commandes **DDL**, **CREATE TABLE … AS**, **DESC**,
**DROP**, **ALTER TABLE** sous toutes ses formes, puis le DML **INSERT**,
**UPDATE**, **DELETE** et **TRUNCATE**). Les exemples sont en **MySQL**.

> **En bref.** SQL (*Structured Query Language*, prononcé « **sequel** »,
> créé par **IBM**) est le langage **standard** des SGBD relationnels ; ses
> instructions sont **déclaratives** et **pas sensibles à la casse**. 4
> familles : **DDL** (structure : CREATE, ALTER, DROP, TRUNCATE, RENAME —
> **auto-commit**), **DML** (données : SELECT, INSERT, UPDATE, DELETE),
> **DCL** (droits : GRANT, REVOKE), **TCL** (transactions : COMMIT,
> ROLLBACK). Les **constraints** : **PRIMARY KEY** (= NOT NULL + UNIQUE),
> **FOREIGN KEY**, **NOT NULL**, **UNIQUE**, **CHECK**, **DEFAULT**. **UPDATE**
> et **DELETE** sans **WHERE** touchent **toutes** les lignes. **DELETE**
> (DML, WHERE possible) ≠ **TRUNCATE** (DDL, vide tout, pas de WHERE) ≠
> **DROP** (supprime la table elle-même).

---

## 1. SQL et ses 4 familles de commandes

```diagram
{
  "title": "Les 4 familles de commandes SQL (slide « Example of SQL statements »).",
  "nodes": [
    { "id": "sql", "x": 425, "y": 40, "w": 120, "label": "SQL", "tone": "neutral", "filled": true, "bold": true },
    { "id": "ddl", "x": 110, "y": 150, "w": 190, "label": "DDL\nData Definition Language", "tone": "sky", "filled": true, "size": 12 },
    { "id": "dml", "x": 320, "y": 150, "w": 190, "label": "DML\nData Manipulation", "tone": "emerald", "filled": true, "size": 12 },
    { "id": "dcl", "x": 530, "y": 150, "w": 190, "label": "DCL\nData Control", "tone": "amber", "filled": true, "size": 12 },
    { "id": "tcl", "x": 740, "y": 150, "w": 190, "label": "TCL\nTransaction Control", "tone": "violet", "filled": true, "size": 12 },
    { "id": "ddl2", "x": 110, "y": 265, "w": 190, "shape": "note", "tone": "sky", "size": 12, "label": "CREATE, ALTER, DROP,\nTRUNCATE, RENAME, USE" },
    { "id": "dml2", "x": 320, "y": 265, "w": 190, "shape": "note", "tone": "emerald", "size": 12, "label": "SELECT, INSERT INTO,\nUPDATE, DELETE" },
    { "id": "dcl2", "x": 530, "y": 265, "w": 190, "shape": "note", "tone": "amber", "size": 12, "label": "GRANT, REVOKE" },
    { "id": "tcl2", "x": 740, "y": 265, "w": 190, "shape": "note", "tone": "violet", "size": 12, "label": "COMMIT, ROLLBACK" }
  ],
  "edges": [
    { "from": "sql", "to": "ddl" }, { "from": "sql", "to": "dml" }, { "from": "sql", "to": "dcl" }, { "from": "sql", "to": "tcl" },
    { "from": "ddl", "to": "ddl2", "arrow": "none" }, { "from": "dml", "to": "dml2", "arrow": "none" }, { "from": "dcl", "to": "dcl2", "arrow": "none" }, { "from": "tcl", "to": "tcl2", "arrow": "none" }
  ]
}
```

| Famille | Agit sur… | Commandes | À savoir |
|---|---|---|---|
| **DDL** | la **structure** (tables, bases) | **create, alter, truncate, drop, rename** | **auto-committed** : les changements sont **enregistrés définitivement** |
| **DML** | les **données** (lignes) | **SELECT, INSERT INTO, UPDATE, DELETE** | |
| **DCL** | les **droits** | **GRANT, REVOKE** | |
| **TCL** | les **transactions** | **COMMIT, ROLLBACK** | |

Points de la slide d'introduction : SQL a été **développé par IBM**, se
prononce **« sequel »**, sert à **stocker, manipuler et récupérer** des
données, et c'est **le langage standard** des bases relationnelles.

## 2. Base de données : CREATE DATABASE, USE

```sql
CREATE DATABASE mydatabase;   -- toutes les tables sont stockées dans une base
USE mydatabase;               -- choisir la base courante quand il y en a plusieurs
```

## 3. CREATE TABLE et data types

```sql
CREATE TABLE table_name
(
  column_name  data_type [UNIQUE | NOT NULL],
  [PRIMARY KEY (column_name),]
  [FOREIGN KEY (foreign_key_column) REFERENCES parent_table_name (column)]
);
```

Règles d'écriture (slide « Note the following features ») :

- la **liste des attributs** est entre **parenthèses** ;
- une **virgule** après chaque attribut (pas après le dernier) ;
- la commande se termine par un **point-virgule** ;
- une **PK** contient implicitement **NOT NULL** et **UNIQUE** (**entity
  integrity**) ;
- les instructions SQL **ne sont pas sensibles à la casse**.

### Data types (MySQL)

| Type | Taille | Description |
|---|---|---|
| **CHAR(Length)** | Length octets | chaîne de **longueur fixe**, 0 à 255 caractères |
| **VARCHAR(Length)** | longueur + 1 octet | chaîne de **longueur variable**, 0 à 255 (voir piège) |
| TINYTEXT / TEXT / MEDIUMTEXT / LONGTEXT | longueur + 1 / 2 / 3 / 4 | max 255 / 65 535 / 16 777 215 / 4 294 967 295 caractères |
| **TINYINT** | **1** octet | −128 à 127 (0 à 255 unsigned) |
| SMALLINT | 2 octets | −32 768 à 32 767 (0 à 65 535 unsigned) |
| MEDIUMINT | 3 octets | −8 388 608 à 8 388 607 |
| **INT** | **4** octets | −2 147 483 648 à 2 147 483 647 |
| BIGINT | 8 octets | ±9,2 × 10<sup>18</sup> |
| **FLOAT** | 4 octets | petit nombre à virgule flottante |
| **DOUBLE(Length, Decimals)** | 8 octets | grand nombre à virgule flottante |
| **DECIMAL(Length, Decimals)** | Length + 1 ou + 2 | nombre à **virgule fixe** (stocké comme une chaîne) |
| **DATE** | 3 octets | **YYYY-MM-DD** |
| **DATETIME** | 8 octets | **YYYY-MM-DD HH:MM:SS** |
| **TIMESTAMP** | 4 octets | YYYYMMDDHHMMSS, plage jusqu'en **2037** (en réalité janvier 2038) |
| **TIME** | 3 octets | **HH:MM:SS** |
| **ENUM** | 1 ou 2 octets | **une** valeur parmi une liste |
| **SET** | 1, 2, 3, 4 ou 8 | **plusieurs** valeurs parmi une liste |

> **Erreur de la slide :** VARCHAR est décrit comme « a **fixed**-length
> field », copié de la ligne CHAR. C'est faux : **CHAR = longueur fixe**
> (complété par des espaces), **VARCHAR = longueur variable** (d'où « String
> length + 1 bytes »).
>
> **DECIMAL(7, 0)** = 7 chiffres au total, **0** après la virgule : 3500.00
> est stocké **3500**. **DECIMAL(18, 2)** = 18 chiffres dont **2** décimales.

## 4. Les 6 constraints

Les **constraints** imposent des **règles** aux données : elles **empêchent
la saisie de données invalides**, garantissent la **fiabilité** des données,
et peuvent **empêcher la suppression** d'une table dont d'autres dépendent.
On les déclare dans **CREATE TABLE** ou après coup avec **ALTER TABLE**, au
**niveau colonne** (une seule colonne) ou au **niveau table** (plusieurs
colonnes possibles).

| Constraint | Rôle |
|---|---|
| **PRIMARY KEY** | identifie **chaque ligne** de façon unique ; applique **automatiquement NOT NULL + UNIQUE** |
| **FOREIGN KEY** | **relie deux tables** (*referencing key*) : la FK d'une table correspond à la **PK** d'une autre |
| **NOT NULL** | la colonne **ne peut pas** être NULL ; **NULL ≠ « pas de donnée »**, c'est une donnée **inconnue** |
| **UNIQUE** | toutes les valeurs de la colonne sont **différentes** |
| **CHECK** | toutes les valeurs **satisfont une condition** ; si elle est fausse, la ligne est **refusée** |
| **DEFAULT** | **valeur par défaut** quand **INSERT INTO** n'en fournit pas |

```diagram
{
  "title": "department (parent) et employee (enfant) : les constraints de l'« ACTIVITY » de la Lecture 18.",
  "nodes": [
    { "id": "d", "x": 130, "y": 40, "shape": "table", "size": 11, "label": "department", "rows": [["Colonne","Type","Constraint"],["dept_id","int(3)","PRIMARY KEY"],["dept_name","varchar(20)","UNIQUE"]], "mark": [1], "cols": [75,80,95] },
    { "id": "e", "x": 520, "y": 40, "shape": "table", "size": 11, "label": "employee", "rows": [["Colonne","Type","Constraint"],["emp_id","VARCHAR(5)","PRIMARY KEY"],["emp_name","VARCHAR(15)","NOT NULL"],["entrydate","TIMESTAMP","DEFAULT CURRENT_TIMESTAMP"],["salary","DECIMAL(7,0)","DEFAULT 3500.00"],["dept_id","int(3)","FOREIGN KEY"]], "mark": [1,5], "cols": [75,90,190] }
  ],
  "edges": [ { "from": "e", "to": "d", "label": "REFERENCES department(dept_id)", "via": [[520, 240], [130, 240]] } ]
}
```

```sql
CREATE TABLE department
(
  dept_id    int(3) PRIMARY KEY,
  dept_name  varchar(20) UNIQUE
);

CREATE TABLE employee
(
  emp_id     VARCHAR(5) PRIMARY KEY,
  emp_name   VARCHAR(15) NOT NULL,
  entrydate  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  salary     DECIMAL(7,0) DEFAULT 3500.00,
  dept_id    int(3),
  FOREIGN KEY (dept_id) REFERENCES department (dept_id)
);
```

> **Ordre obligatoire :** créer **department d'abord**. La FK d'employee
> référence une table qui doit **déjà exister**. Pour la même raison, on ne
> peut pas insérer un employé avec un dept_id **absent** de department.

### Ajouter / supprimer chaque constraint

| Constraint | Dans CREATE TABLE | Ajouter avec ALTER TABLE | Supprimer |
|---|---|---|---|
| **PRIMARY KEY** (1 colonne) | `dept_id int(3) PRIMARY KEY` (niveau colonne) ou `PRIMARY KEY (dept_id)` (niveau table) | `ALTER TABLE department ADD PRIMARY KEY (dept_id);` | `ALTER TABLE department DROP PRIMARY KEY;` |
| **PK composite** | `PRIMARY KEY (ID, NAME)` (**niveau table obligatoire**) | `ALTER TABLE customers ADD PRIMARY KEY (ID, NAME);` | idem |
| **FOREIGN KEY** | `FOREIGN KEY (dept_id) REFERENCES department (dept_id)` | `ALTER TABLE employee ADD FOREIGN KEY (dept_id) REFERENCES department (dept_id);` | `ALTER TABLE employee DROP FOREIGN KEY nom_de_la_fk;` |
| **NOT NULL** | `dept_name varchar(20) NOT NULL` | `ALTER TABLE department MODIFY dept_name varchar(20) NOT NULL;` | `ALTER TABLE department MODIFY dept_name varchar(20) NULL;` |
| **UNIQUE** | `dept_name varchar(20) UNIQUE` | `ALTER TABLE department MODIFY dept_name varchar(20) UNIQUE;` ou `ALTER TABLE customers ADD CONSTRAINT myUniqueConstraint UNIQUE (AGE, SALARY);` | `ALTER TABLE customers DROP INDEX myUniqueConstraint;` |
| **CHECK** | `AGE INT CHECK (AGE >= 18)` | `ALTER TABLE customers ADD CONSTRAINT myCheckConstraint CHECK (AGE >= 18);` ou `MODIFY AGE INT NOT NULL CHECK (AGE >= 18);` | `ALTER TABLE customers DROP CHECK myCheckConstraint;` |
| **DEFAULT** | `SALARY DECIMAL(18,2) DEFAULT 3000.00` | `ALTER TABLE customers MODIFY SALARY DECIMAL(18,2) DEFAULT 5000.00;` | `ALTER TABLE customers ALTER COLUMN SALARY DROP DEFAULT;` |

> **Corrections des slides :**
> - **DROP FOREIGN KEY** : la slide écrit `ALTER TABLE EMPLOYEE DROP FOREIGN
>   KEY;`. Il faut le **nom de la contrainte** (une table peut avoir
>   plusieurs FK), par exemple `DROP FOREIGN KEY employee_ibfk_1`.
> - **DELETE CHECK CONSTRAINT** : la slide recopie la commande **ADD
>   CONSTRAINT**. Pour supprimer : `DROP CHECK myCheckConstraint` (MySQL)
>   ou `DROP CONSTRAINT myCheckConstraint` (standard SQL).
> - « MySQL does not support CHECK » : c'était vrai **avant MySQL 8.0.16**.
>   Les versions récentes appliquent CHECK.
> - Une **constraint nommée** (`ADD CONSTRAINT nom …`) peut couvrir
>   **plusieurs colonnes** et se supprime **par son nom**.

## 5. Les autres commandes DDL (Lecture 18)

| But | Commande |
|---|---|
| créer une table **à partir d'une requête** (structure + données) | `CREATE TABLE employee2 AS SELECT * FROM employee;` ou `… AS SELECT emp_id, emp_name FROM employee;` |
| afficher la **structure** d'une table | `DESCRIBE employee;` ou `DESC employee;` |
| **supprimer la table** entière (structure + données) | `DROP TABLE employee2;` |
| **renommer** une table | `ALTER TABLE employee2 RENAME TO staff;` |
| **ajouter une** colonne | `ALTER TABLE staff ADD email varchar(50);` |
| **ajouter plusieurs** colonnes | `ALTER TABLE staff ADD (email varchar(50), city varchar(45));` |
| **modifier** le type / NULL d'une colonne | `ALTER TABLE staff MODIFY email varchar(100) NOT NULL;` |
| **supprimer** une colonne | `ALTER TABLE staff DROP COLUMN city;` |
| **renommer** une colonne | `ALTER TABLE staff CHANGE email email_address varchar(50);` |

```diagram
{
  "title": "ALTER TABLE : le mot-clé après le nom de la table dit ce qu'on fait.",
  "nodes": [
    { "id": "a", "x": 100, "y": 160, "w": 170, "label": "ALTER TABLE staff", "tone": "sky", "filled": true, "bold": true, "size": 12 },
    { "id": "r", "x": 560, "y": 40, "w": 300, "label": "RENAME TO new_name → renommer la table", "size": 11 },
    { "id": "ad", "x": 560, "y": 100, "w": 300, "label": "ADD col type → ajouter (ADD (…, …) : plusieurs)", "size": 11 },
    { "id": "mo", "x": 560, "y": 160, "w": 300, "label": "MODIFY col nouveau_type → changer le type", "size": 11 },
    { "id": "ch", "x": 560, "y": 220, "w": 300, "label": "CHANGE old new type → renommer la colonne", "size": 11 },
    { "id": "dr", "x": 560, "y": 280, "w": 300, "label": "DROP COLUMN col → supprimer la colonne", "size": 11 }
  ],
  "edges": [ { "from": "a", "to": "r" }, { "from": "a", "to": "ad" }, { "from": "a", "to": "mo" }, { "from": "a", "to": "ch" }, { "from": "a", "to": "dr" } ]
}
```

> **MODIFY vs CHANGE :** **MODIFY** garde le **nom** et change le **type** ;
> **CHANGE** donne un **nouveau nom** (et il faut **répéter le type**, même
> s'il ne change pas).

## 6. DML : INSERT, UPDATE, DELETE

### INSERT INTO : ajouter des lignes

```sql
INSERT INTO table_name (column1, column2, …) VALUES (value1, value2, …);

-- toutes les colonnes, dans l'ordre de la table :
INSERT INTO employee VALUES ('A07', 'ANA', '2000-05-13', 4500, 1);

-- seulement certaines colonnes (au moins la clé primaire) :
INSERT INTO employee (emp_id, emp_name) VALUES ('A07', 'ANA');
```

- **Sans liste de colonnes** : il faut une valeur **pour chaque colonne**,
  **dans l'ordre** de la table.
- **Avec liste** : les colonnes absentes prennent leur **DEFAULT** (ou NULL)
  ; ici entrydate = maintenant, salary = **3500**, dept_id = NULL.
- Les **textes et dates** vont **entre apostrophes** : `'ANA'`,
  `'2000-05-13'`.

> **Coquille de la slide :** la 2e requête écrit `(empno, empname)` alors
> que les colonnes s'appellent **emp_id** et **emp_name**. Avec les vrais
> noms, elle fonctionne. Les deux INSERT utilisent le même **'A07'** : le
> second serait **refusé** (PRIMARY KEY dupliquée).

### UPDATE : modifier des lignes

```sql
UPDATE table_name SET column_name = new_value WHERE column_name = some_value;
```

```diagram
{
  "title": "Table Person : UPDATE … SET FirstName = 'Nina' WHERE LastName = 'Rahmat', puis SET Address = 'Gita 12', City = 'Kuching' (plusieurs colonnes, séparées par des virgules).",
  "nodes": [
    { "id": "a", "x": 160, "y": 40, "shape": "table", "size": 11, "label": "Avant", "rows": [["LastName","FirstName","Address","City"],["Nilsen","Fred","Matang 22","Kuching"],["Rahmat","","Gita 67",""]], "cols": [70,75,80,65] },
    { "id": "b", "x": 640, "y": 40, "shape": "table", "size": 11, "label": "Après les deux UPDATE", "rows": [["LastName","FirstName","Address","City"],["Nilsen","Fred","Matang 22","Kuching"],["Rahmat","Nina","Gita 12","Kuching"]], "mark": [2], "cols": [70,75,80,65] }
  ],
  "edges": [ { "from": "a", "to": "b", "label": "2 × UPDATE" } ]
}
```

```sql
UPDATE Person SET FirstName = 'Nina' WHERE LastName = 'Rahmat';
UPDATE Person SET Address = 'Gita 12', City = 'Kuching' WHERE LastName = 'Rahmat';
```

> **Piège n° 1 de l'exam :** **UPDATE sans WHERE** modifie **toutes** les
> lignes de la table.

### DELETE : supprimer des lignes

```sql
DELETE FROM Person WHERE LastName = 'Rahmat';   -- supprime Nina Rahmat
DELETE FROM Person;                             -- supprime TOUTES les lignes
```

Sans WHERE, DELETE vide la table mais **la structure, les attributs et les
index restent**.

### TRUNCATE, DELETE, DROP

```diagram
{
  "title": "Trois façons de « supprimer » : seul DROP fait disparaître la table elle-même.",
  "nodes": [
    { "id": "de", "x": 130, "y": 60, "w": 220, "label": "DELETE FROM t [WHERE …]", "tone": "emerald", "filled": true, "size": 12 },
    { "id": "tr", "x": 400, "y": 60, "w": 220, "label": "TRUNCATE TABLE t", "tone": "amber", "filled": true, "size": 12 },
    { "id": "dr", "x": 670, "y": 60, "w": 220, "label": "DROP TABLE t", "tone": "rose", "filled": true, "size": 12 },
    { "id": "de2", "x": 130, "y": 170, "w": 220, "shape": "note", "tone": "emerald", "size": 11, "label": "DML\nlignes choisies (WHERE)\nou toutes si pas de WHERE\nla table reste" },
    { "id": "tr2", "x": 400, "y": 170, "w": 220, "shape": "note", "tone": "amber", "size": 11, "label": "DDL\nTOUTES les lignes\nPAS de WHERE possible\nla table reste (vide)" },
    { "id": "dr2", "x": 670, "y": 170, "w": 220, "shape": "note", "tone": "rose", "size": 11, "label": "DDL\nstructure + données\nla table n'existe plus" }
  ],
  "edges": [ { "from": "de", "to": "de2", "arrow": "none" }, { "from": "tr", "to": "tr2", "arrow": "none" }, { "from": "dr", "to": "dr2", "arrow": "none" } ]
}
```

| | DELETE | TRUNCATE | DROP |
|---|---|---|---|
| Famille | **DML** | **DDL** | **DDL** |
| WHERE possible ? | **oui** | **non** | non |
| Lignes supprimées | celles du WHERE (toutes sinon) | **toutes** | toutes |
| La table existe encore ? | **oui** | **oui** (vide) | **non** |

---

## Pièges d'exam

- SQL = **IBM**, « **sequel** », **pas sensible à la casse** (sauf les
  valeurs entre apostrophes, selon le SGBD).
- **TRUNCATE est du DDL**, DELETE du DML. **Les commandes DDL sont
  auto-committed.**
- **USE** apparaît avec le DDL sur la slide ; **SELECT** fait partie du
  **DML**.
- **PRIMARY KEY = NOT NULL + UNIQUE** ; une PK **composite** se déclare au
  **niveau table** : `PRIMARY KEY (ID, NAME)`.
- **NULL** = valeur **inconnue**, pas « vide » ni 0.
- **CHAR** = longueur fixe, **VARCHAR** = variable (la slide se trompe).
- Créer la table **parent** (department) **avant** l'enfant (employee) ;
  une FK ne peut pointer que vers une valeur **existante**.
- **MODIFY** = changer le type ; **CHANGE** = renommer (+ type) ; **RENAME
  TO** = renommer la **table** ; **DROP COLUMN** = supprimer une colonne.
- **UPDATE / DELETE sans WHERE** = **toute** la table.
- UPDATE de plusieurs colonnes : `SET a = …, b = …` (une **virgule**, pas
  AND).
- INSERT sans liste de colonnes : **toutes** les valeurs **dans l'ordre**.
- DELETE ≠ TRUNCATE ≠ DROP (tableau ci-dessus).

## À retenir

- DDL (CREATE, ALTER, DROP, TRUNCATE, RENAME) / DML (SELECT, INSERT,
  UPDATE, DELETE) / DCL (GRANT, REVOKE) / TCL (COMMIT, ROLLBACK).
- 6 constraints : PRIMARY KEY, FOREIGN KEY, NOT NULL, UNIQUE, CHECK,
  DEFAULT ; niveau colonne ou niveau table ; ALTER TABLE ADD / MODIFY /
  DROP.
- `CREATE TABLE t2 AS SELECT …`, `DESC t`, `DROP TABLE t`.
- `INSERT INTO t (cols) VALUES (…)`, `UPDATE t SET … WHERE …`, `DELETE FROM
  t WHERE …`, `TRUNCATE TABLE t`.
