# Database Design — Week 10 · Relational Algebra 3 & 4 : Joins, Set Operators, Division, Rename, Aggregates

**Cours** : deux lectures cette semaine.

- **Lecture 15**, *Relational Algebra Operations – 3* : le **Cartesian (Cross)
  Product ×**, la **Natural / Inner Join ⋈** et les **Outer Joins** (**left
  ⟕, right ⟖, full ⟗**), avec des requêtes sur **plusieurs tables**
  (Student, Department, Academic, Guide, Faculty).
- **Lecture 16**, *Relational Algebra Operations – 4* : les **set operators**
  (**∪ ∩ −**, sections 3.6), la **division ÷** (3.7), le **rename ρ** (3.8)
  et les **aggregate functions 𝒢** (3.9), avec l'exercice
  Employee / Works / Company / Managers.

> **En bref.** **R1 × R2** associe **chaque** tuple de R1 à **chaque** tuple
> de R2 : **attributs = attributs de R1 + attributs de R2**, **tuples = n1 ×
> n2**. La **natural join R1 ⋈ R2** = cross product, puis on **garde les
> lignes où les attributs communs sont égaux**, puis on **supprime la colonne
> en double** ; il faut **au moins un attribut commun**. Les **outer joins**
> récupèrent les lignes **sans correspondance** et complètent avec **NULL** :
> **left** garde tout R1, **right** garde tout R2, **full** garde les deux.
>
> **∪ ∩ −** exigent deux relations **union compatible** (**même nombre de
> colonnes**, **mêmes types** colonne par colonne) ; ∪ et ∩ sont
> **commutatifs**, **− ne l'est pas**. **R1 ÷ R2** = les valeurs de R1
> associées à **TOUS** les tuples de R2 (« **pour tous** », attributs = R1 −
> R2). **ρ** renomme la relation et/ou ses attributs. **𝒢** applique **sum,
> max, min, avg, count** et renvoie **une seule valeur** par fonction.

---

## 1. Cartesian Product (Cross Product) ×

| | |
|---|---|
| **Symbol** | **×** (Cross) |
| **Notation** | **Relation-1 (R1) × Relation-2 (R2)** ou **Algebra-1 × Algebra-2** |
| **Operation** | multiplie **chaque tuple** de R1 par **chaque tuple** de R2 |
| **Attributs du résultat** | attributs de R1 **+** attributs de R2 |
| **Tuples du résultat** | tuples de R1 **×** tuples de R2 |

Si les deux relations ont un attribut **du même nom**, on les distingue par
**relation-name.attribute-name** : `Student.RNo`, `Result.RNo`.

```diagram
{
  "title": "(Student) × (Result) : 2 × 2 = 4 tuples, 3 + 2 = 5 attributs. Chaque étudiant est associé à CHAQUE résultat, même ceux qui ne sont pas les siens.",
  "nodes": [
    { "id": "s", "x": 90, "y": 30, "shape": "table", "size": 11, "label": "Student", "rows": [["RNo","Name","Branch"],["101","Raju","CE"],["102","Mitesh","ME"]], "cols": [45,55,50] },
    { "id": "r", "x": 90, "y": 150, "shape": "table", "size": 11, "label": "Result", "rows": [["RNo","SPI"],["101","8"],["102","9"]], "cols": [45,40] },
    { "id": "o", "x": 420, "y": 70, "shape": "table", "size": 11, "label": "(Student) × (Result)", "rows": [["Student.RNo","Name","Branch","Result.RNo","SPI"],["101","Raju","CE","101","8"],["101","Raju","CE","102","9"],["102","Mitesh","ME","101","8"],["102","Mitesh","ME","102","9"]], "mark": [1,4], "cols": [80,55,50,75,35] }
  ],
  "edges": [ { "from": "s", "to": "o", "label": "×" }, { "from": "r", "to": "o" } ]
}
```

On peut faire le produit **d'expressions** :

| Requête | Algèbre | Résultat |
|---|---|---|
| seulement RNo, Name, Branch de Student et RNo, SPI, BL de Result | **∏<sub>RNo, Name, Branch</sub>(Student) × ∏<sub>RNo, SPI, BL</sub>(Result)** | 2 × 2 = 4 tuples, 6 attributs |
| seulement les étudiants **CE en Sem 3** et les résultats **SPI > 7 et BL < 1** | **σ<sub>Branch='CE' ∧ Sem=3</sub>(Student) × σ<sub>SPI>7 ∧ BL<1</sub>(Result)** | 2 étudiants (Raju, Om) × 1 résultat (103) = **2** tuples |

> Le cross product **ne vérifie rien** : il fabrique des lignes
> **incohérentes** (Raju associé au SPI de l'étudiant 102). C'est la jointure
> qui les élimine.

## 2. Natural Join / Inner Join ⋈

| | |
|---|---|
| **Symbol** | **⋈** |
| **Notation** | **Relation-1 (R1) ⋈ Relation-2 (R2)** ou **Algebra-1 ⋈ Algebra-2** |
| **Operation** | récupère les **données cohérentes** de plusieurs relations : combine les lignes qui **satisfont la condition** (valeurs égales sur l'attribut commun) |
| **Condition** | il faut **au moins un attribut (colonne) commun** aux deux relations |

```flowchart
{
  "title": "Les 3 étapes d'une natural join.",
  "nodes": [
    { "id": "s", "kind": "start", "label": "R1 ⋈ R2" },
    { "id": "a", "kind": "process", "label": "Step 1 : Cartesian product R1 × R2" },
    { "id": "b", "kind": "process", "label": "Step 2 : supprimer les tuples incohérents\n(R1.attr commun ≠ R2.attr commun)" },
    { "id": "c", "kind": "process", "label": "Step 3 : supprimer la colonne en double" },
    { "id": "e", "kind": "end", "label": "Résultat" }
  ],
  "edges": [ { "from": "s", "to": "a" }, { "from": "a", "to": "b" }, { "from": "b", "to": "c" }, { "from": "c", "to": "e" } ]
}
```

```diagram
{
  "title": "(Student) ⋈ (Result) : Result ne contient que 101 et 103. Seul 101 existe des deux côtés → une seule ligne.",
  "nodes": [
    { "id": "s", "x": 80, "y": 30, "shape": "table", "size": 11, "label": "Student", "rows": [["RNo","Name","Branch"],["101","Raju","CE"],["102","Mitesh","ME"]], "cols": [45,55,50] },
    { "id": "r", "x": 80, "y": 150, "shape": "table", "size": 11, "label": "Result", "rows": [["RNo","SPI"],["101","8"],["103","9"]], "cols": [45,40] },
    { "id": "x", "x": 360, "y": 60, "shape": "table", "size": 11, "label": "Step 1 : ×  (4 tuples)", "rows": [["S.RNo","Name","Branch","R.RNo","SPI"],["101","Raju","CE","101","8"],["101","Raju","CE","103","9"],["102","Mitesh","ME","101","8"],["102","Mitesh","ME","103","9"]], "mark": [1], "cols": [45,55,50,45,35] },
    { "id": "o", "x": 660, "y": 60, "shape": "table", "size": 11, "label": "Step 2 (S.RNo = R.RNo) + 3", "rows": [["RNo","Name","Branch","SPI"],["101","Raju","CE","8"]], "cols": [45,50,50,35] }
  ],
  "edges": [ { "from": "s", "to": "x" }, { "from": "r", "to": "x" }, { "from": "x", "to": "o" } ]
}
```

Deuxième exemple : **(Branch) ⋈ (Faculty)** sur l'attribut commun **BID** :

| BID | BName | HOD | FID | FName |
|---|---|---|---|---|
| 1 | CE | Shah | 101 | Raj |
| 2 | ME | Patel | 103 | Meet |

Équivalent SQL : `SELECT * FROM Student NATURAL JOIN Result;` ou
`SELECT … FROM Student s JOIN Result r ON s.RNo = r.RNo;`.

## 3. Requêtes sur plusieurs tables

Le schéma des exemples et exercices :

```diagram
{
  "title": "Les 5 relations. Les attributs communs (Rno, Did, Fid) servent aux natural joins.",
  "nodes": [
    { "id": "st", "x": 120, "y": 40, "w": 270, "label": "Student (Rno, Sname, Address, City, Mobile)", "tone": "sky", "filled": true, "size": 11 },
    { "id": "ac", "x": 120, "y": 140, "w": 220, "label": "Academic (Rno, Did, SPI, CPI, Backlog)", "tone": "amber", "filled": true, "size": 11 },
    { "id": "de", "x": 120, "y": 240, "w": 220, "label": "Department (Did, Dname)", "tone": "emerald", "filled": true, "size": 11 },
    { "id": "gu", "x": 450, "y": 40, "w": 220, "label": "Guide (Rno, PName, Fid)", "tone": "violet", "filled": true, "size": 11 },
    { "id": "fa", "x": 450, "y": 200, "w": 240, "label": "Faculty (Fid, Fname, Subject, Did, Salary)", "tone": "rose", "filled": true, "size": 11 }
  ],
  "edges": [
    { "from": "st", "to": "ac", "arrow": "none", "label": "Rno" },
    { "from": "ac", "to": "de", "arrow": "none", "label": "Did" },
    { "from": "st", "to": "gu", "arrow": "none", "label": "Rno" },
    { "from": "gu", "to": "fa", "arrow": "none", "label": "Fid" },
    { "from": "fa", "to": "de", "arrow": "none", "label": "Did" }
  ]
}
```

**Méthode** : repérer **les tables qui contiennent** les colonnes demandées et
celles de la condition ; les **joindre** (en suivant les attributs communs) ;
appliquer **σ** ; puis **∏**.

| Requête (slides) | Algèbre |
|---|---|
| nom des étudiants avec leur département et leur SPI, pour le département **CE** | **∏<sub>Sname, Dname, SPI</sub>(σ<sub>Dname='CE'</sub>(Student ⋈ (Department ⋈ Academic)))** |
| nom des étudiants et nom de leur projet, dont le guide est « K. R » | **∏<sub>Sname, PName</sub>(σ<sub>Fname='K. R'</sub>(Student ⋈ (Guide ⋈ Faculty)))** |

> La slide écrit le guide « K. R » dans la question et « K.H » dans la
> réponse : c'est la même requête, seule la valeur change.

### Exercices (corrigé proposé)

| # | Requête | Algèbre relationnelle |
|---|---|---|
| 1 | nom des étudiants et département, **backlog 0** | **∏<sub>Sname, Dname</sub>(σ<sub>Backlog=0</sub>(Student ⋈ Academic ⋈ Department))** |
| 2 | nom, département et salaire des enseignants : salaire **> 25000** et département **CE** | **∏<sub>Fname, Dname, Salary</sub>(σ<sub>Salary>25000 ∧ Dname='CE'</sub>(Faculty ⋈ Department))** |
| 3 | nom des enseignants de **CE et ME** dont le salaire **> 50000** | **∏<sub>Fname</sub>(σ<sub>(Dname='CE' ∨ Dname='ME') ∧ Salary>50000</sub>(Faculty ⋈ Department))** |
| 4 | nom des étudiants et projet, étudiants de **CE** dont le guide est « Z.Z. Patel » | **∏<sub>Sname, PName</sub>(σ<sub>Dname='CE' ∧ Fname='Z.Z. Patel'</sub>(Student ⋈ Academic ⋈ Department ⋈ Guide ⋈ Faculty))** |
| 5 | nom et département des enseignants de **CE** qui enseignent **« CPU »** avec un salaire **> 25000** | **∏<sub>Fname, Dname</sub>(σ<sub>Dname='CE' ∧ Subject='CPU' ∧ Salary>25000</sub>(Faculty ⋈ Department))** |
| 6 | nom des étudiants et département, projet **« Hackathon »** avec le guide « I. I. Shah » | **∏<sub>Sname, Dname</sub>(σ<sub>PName='Hackathon' ∧ Fname='I. I. Shah'</sub>(Student ⋈ Academic ⋈ Department ⋈ Guide ⋈ Faculty))** |

> **Subtilité (n° 4 et 6) :** une natural join égalise **tous** les attributs
> de même nom. **Did** est à la fois dans Academic et dans Faculty : joindre
> les cinq tables d'un coup impose donc que le **guide soit du même
> département que l'étudiant**. Si l'énoncé ne le garantit pas, on joint
> séparément : **∏<sub>Sname, PName</sub>(σ<sub>Dname='CE'</sub>(Student ⋈
> Academic ⋈ Department) ⋈ ∏<sub>Rno, PName</sub>(σ<sub>Fname='Z.Z.
> Patel'</sub>(Guide ⋈ Faculty)))**. Au quiz, la forme des slides (tout
> joindre, puis σ, puis ∏) est attendue.

## 4. Outer Joins

Dans une natural join, les lignes **sans correspondance disparaissent**. Pour
les garder, on utilise une **outer join** ; les attributs manquants sont
**complétés par NULL**. Il faut **un attribut commun**.

| Outer join | Symbole | Garde toutes les lignes de… |
|---|---|---|
| **Left Outer Join** | **⟕** | la relation de **gauche** (R1) |
| **Right Outer Join** | **⟖** | la relation de **droite** (R2) |
| **Full Outer Join** | **⟗** | des **deux** (left + right) |

```diagram
{
  "title": "Student (101 Raj, 102 Meet) et Result (101, 103). 101 correspond ; 102 n'a pas de résultat ; 103 n'a pas d'étudiant.",
  "nodes": [
    { "id": "s", "x": 80, "y": 30, "shape": "table", "size": 11, "label": "Student", "rows": [["RollNo","Name","Branch"],["101","Raj","CE"],["102","Meet","ME"]], "cols": [55,45,50] },
    { "id": "r", "x": 80, "y": 150, "shape": "table", "size": 11, "label": "Result", "rows": [["RollNo","SPI"],["101","8"],["103","9"]], "cols": [55,40] },
    { "id": "l", "x": 330, "y": 30, "shape": "table", "size": 11, "label": "Student ⟕ Result", "rows": [["RollNo","Name","Branch","SPI"],["101","Raj","CE","8"],["102","Meet","ME","NULL"]], "mark": [2], "cols": [55,45,50,45] },
    { "id": "rr", "x": 330, "y": 150, "shape": "table", "size": 11, "label": "Student ⟖ Result", "rows": [["RollNo","Name","Branch","SPI"],["101","Raj","CE","8"],["103","NULL","NULL","9"]], "mark": [2], "cols": [55,45,50,45] },
    { "id": "f", "x": 590, "y": 80, "shape": "table", "size": 11, "label": "Student ⟗ Result", "rows": [["RollNo","Name","Branch","SPI"],["101","Raj","CE","8"],["102","Meet","ME","NULL"],["103","NULL","NULL","9"]], "mark": [2,3], "cols": [55,45,50,45] }
  ],
  "edges": []
}
```

| Expression | Résultat |
|---|---|
| **(Student) ⋈ (Result)** | 101 Raj CE 8 (une seule ligne) |
| **(Student) ⟕ (Result)** | 101 Raj CE 8 ; **102 Meet ME NULL** |
| **(Student) ⟖ (Result)** | 101 Raj CE 8 ; **103 NULL NULL 9** |
| **(Student) ⟗ (Result)** | 101 ; 102 (SPI NULL) ; 103 (Name, Branch NULL) |
| **∏<sub>RollNo, Name, SPI</sub>((Student) ⟕ (Result))** | 101 Raj 8 ; 102 Meet NULL |
| **∏<sub>RollNo, Name, SPI</sub>((Student) ⟖ (Result))** | 101 Raj 8 ; 103 NULL 9 |

### Les « Exercise » des slides : inverser l'ordre

| Expression | Résultat |
|---|---|
| **(Result) ⟕ (Student)** | garde **tout Result** : 101 → Raj CE 8 ; **103 → NULL NULL 9** (= Student ⟖ Result) |
| **(Result) ⟖ (Student)** | garde **tout Student** : 101 ; **102 Meet ME NULL** (= Student ⟕ Result) |
| **(Result) ⟗ (Student)** | **mêmes lignes** que Student ⟗ Result (la full outer join est symétrique) |

> **À retenir :** R1 ⟕ R2 = R2 ⟖ R1 (mêmes lignes, colonnes dans un autre
> ordre). La **full** outer join ne dépend pas de l'ordre.

Équivalents SQL : `LEFT JOIN`, `RIGHT JOIN`, `FULL OUTER JOIN`.

## 5. Set Operators ∪ ∩ − (Lecture 16)

Les set operators **combinent le résultat de deux requêtes** en un seul.

| # | Set operator | Symbole | Garde les tuples… | SQL |
|---|---|---|---|---|
| 1 | **Union** | **∪** | de R1 **ou** de R2 (ou des deux), **sans doublon** | `UNION` |
| 2 | **Intersect / Intersection** | **∩** | **communs** à R1 **et** R2 | `INTERSECT` |
| 3 | **Minus / Set difference** | **−** | de R1 **mais pas** de R2 | `EXCEPT` (`MINUS` en Oracle) |

### Condition : union compatible

Les deux entrées doivent être **union compatible** :

1. **même nombre de colonnes** ;
2. les colonnes **correspondantes** (1re avec 1re, 2e avec 2e…) ont le **même
   type / domaine**. Les **noms** peuvent être différents.

| Tables | Compatible ? | Pourquoi |
|---|---|---|
| A (First_name char, Last_name char, Date_of_Birth **date**) / B (FName char, LName char, PhoneNumber **number**) | **Non** | 3 colonnes chacune, mais la 3e n'a pas le même type |
| A (…, Date_of_Birth **date**) / B (FName, LName, DOB **date**) | **Oui** | 3 colonnes, mêmes types (noms différents : peu importe) |
| Person (PersonID, Name, Address, **Hobby**) / Professor (ProfessorID, Name, OfficeAddress, **Salary**) | **Non** | 4 colonnes, mais la 4e n'a pas le même type |
| **∏<sub>Name, Address</sub>(Person)** / **∏<sub>Name, OfficeAddress</sub>(Professor)** | **Oui** | on **projette** d'abord : 2 colonnes de même type |

> **Astuce d'exam :** deux tables incompatibles deviennent compatibles si on
> **projette** (∏) les mêmes types de colonnes des deux côtés.

### Les trois opérateurs sur Customer / Employee

```diagram
{
  "title": "Customer = {Raju, Suresh, Meet}, Employee = {Meet, Suresh, Manoj}. ∪ = tout (une fois), ∩ = commun, − = à gauche seulement.",
  "nodes": [
    { "id": "c", "x": 70, "y": 40, "shape": "table", "size": 11, "label": "Customer", "rows": [["Name"],["Raju"],["Suresh"],["Meet"]], "cols": [70] },
    { "id": "e", "x": 70, "y": 175, "shape": "table", "size": 11, "label": "Employee", "rows": [["Name"],["Meet"],["Suresh"],["Manoj"]], "cols": [70] },
    { "id": "u", "x": 300, "y": 40, "shape": "table", "size": 11, "label": "Customer ∪ Employee", "rows": [["Name"],["Manoj"],["Meet"],["Raju"],["Suresh"]], "cols": [120] },
    { "id": "i", "x": 480, "y": 40, "shape": "table", "size": 11, "label": "Customer ∩ Employee", "rows": [["Name"],["Meet"],["Suresh"]], "cols": [120] },
    { "id": "m", "x": 660, "y": 40, "shape": "table", "size": 11, "label": "Customer − Employee", "rows": [["Name"],["Raju"]], "cols": [120] },
    { "id": "m2", "x": 660, "y": 175, "shape": "table", "size": 11, "label": "Employee − Customer", "rows": [["Name"],["Manoj"]], "cols": [120] }
  ],
  "edges": []
}
```

Les trois « Exercise » des slides : **et si on inverse les tables ?**

| Expression | Même résultat qu'avant ? |
|---|---|
| (Employee) **∪** (Customer) | **Oui** : l'union est **commutative** |
| (Employee) **∩** (Customer) | **Oui** : l'intersection est **commutative** |
| (Employee) **−** (Customer) | **Non** : on obtient **Manoj** au lieu de **Raju** |

### Avec des tables à plusieurs colonnes : projeter d'abord

Customer (ID, Name, Balance) = {1 Raju 10000 ; 2 Suresh 20000}, Employee (ID,
Name, Dept, Salary) = {2 Suresh CE 8000 ; 3 Manoj ME 9000}. Customer a 3
colonnes, Employee 4 : **pas union compatible** tels quels. On **projette** :

| Question (slides) | Algèbre | Résultat |
|---|---|---|
| personnes **employé ou client** | **∏<sub>Name</sub>(Customer) ∪ ∏<sub>Name</sub>(Employee)** | Manoj, Raju, Suresh |
| personnes **employé et client** | **∏<sub>Name</sub>(Customer) ∩ ∏<sub>Name</sub>(Employee)** | Suresh |
| **employé mais pas client** | **∏<sub>Name</sub>(Employee) − ∏<sub>Name</sub>(Customer)** | Manoj |
| **client mais pas employé** | **∏<sub>Name</sub>(Customer) − ∏<sub>Name</sub>(Employee)** | Raju |

**Corrigé des deux « Exercise » à 4 algèbres** (une ligne est un tuple
entier : deux tuples ne sont égaux que si **toutes** leurs valeurs le sont) :

| Algèbre | Résultat |
|---|---|
| ∏<sub>ID, Name</sub>(Customer) **∪** ∏<sub>ID, Name</sub>(Employee) | (1, Raju), (2, Suresh), (3, Manoj) : **3** tuples, Suresh une seule fois |
| ∏<sub>ID, Name, Balance</sub>(Customer) **∪** ∏<sub>ID, Name, Salary</sub>(Employee) | (1, Raju, 10000), (2, Suresh, 20000), (2, Suresh, 8000), (3, Manoj, 9000) : **4** tuples (20000 ≠ 8000, donc les deux Suresh sont différents) |
| ∏<sub>ID, Name</sub>(Customer) **∩** ∏<sub>ID, Name</sub>(Employee) | (2, Suresh) |
| ∏<sub>ID, Name, Balance</sub>(Customer) **∩** ∏<sub>ID, Name, Salary</sub>(Employee) | **vide** : aucun tuple identique sur les 3 colonnes |
| ∏<sub>ID, Name</sub>(Customer) **−** ∏<sub>ID, Name</sub>(Employee) | (1, Raju) |
| ∏<sub>ID, Name, Balance</sub>(Customer) **−** ∏<sub>ID, Name, Salary</sub>(Employee) | (1, Raju, 10000), (2, Suresh, 20000) : **tout Customer**, rien n'est identique |
| ∏<sub>ID, Name</sub>(Employee) **−** ∏<sub>ID, Name</sub>(Customer) | (3, Manoj) |
| ∏<sub>ID, Name, **Salary**</sub>(Employee) **−** ∏<sub>ID, Name, **Balance**</sub>(Customer) | (2, Suresh, 8000), (3, Manoj, 9000) |

> **Erreur dans la slide (Algebra‑4 du Minus) :** elle écrit
> ∏<sub>ID, Name, Balance</sub>(**Employee**) − ∏<sub>ID, Name,
> Salary</sub>(**Customer**). Employee n'a **pas** de Balance et Customer
> **pas** de Salary : l'expression est **invalide**. La version corrigée est
> la dernière ligne du tableau. Le nom des colonnes du résultat est celui de
> la relation **de gauche**.

## 6. Division Operator ÷

| | |
|---|---|
| **Symbol** | **÷** |
| **Notation** | **R1 ÷ R2** ou **Algebra1 ÷ Algebra2** |
| **Condition** | les attributs de R2 sont un **sous-ensemble strict** (proper subset) des attributs de R1 |
| **Attributs du résultat** | **attributs de R1 − attributs de R2** |
| **Tuples du résultat** | les valeurs de R1 associées à **TOUS** les tuples de R2 |

> **Le mot-clé : « all ».** Dès qu'une question dit « **dans tous les** »,
> « **toutes les** », « **all** » → **division**.

```diagram
{
  "title": "Student ÷ Subject : schéma {Name, Subject} − {Subject} = {Name}. Seuls Rohit et Suresh ont les TROIS matières.",
  "nodes": [
    { "id": "s", "x": 90, "y": 30, "shape": "table", "size": 11, "label": "Student", "rows": [["Name","Subject"],["Raj","DBMS"],["Raj","DS"],["Meet","DS"],["Meet","DF"],["Rohit","DBMS"],["Rohit","DS"],["Rohit","DF"],["Suresh","DBMS"],["Suresh","DF"],["Suresh","DS"]], "mark": [5,6,7,8,9,10], "cols": [60,60] },
    { "id": "j", "x": 300, "y": 30, "shape": "table", "size": 11, "label": "Subject", "rows": [["Subject"],["DBMS"],["DS"],["DF"]], "cols": [70] },
    { "id": "o", "x": 520, "y": 30, "shape": "table", "size": 11, "label": "Student ÷ Subject", "rows": [["Name"],["Rohit"],["Suresh"]], "cols": [140] },
    { "id": "n", "x": 420, "y": 230, "w": 300, "shape": "note", "tone": "amber", "size": 11, "label": "Raj : DBMS, DS (manque DF)\nMeet : DS, DF (manque DBMS)\n→ exclus" }
  ],
  "edges": []
}
```

**Exemple A ÷ B (Sno, PNo)** : A = {S1 : P1 P2 P3 P4 ; S2 : P1 P2 ; S3 : P2 ;
S4 : P2 P4 ; S5 : P4}.

| Diviseur | Contenu | A ÷ B | Pourquoi |
|---|---|---|---|
| B1 | {P2} | **S1, S2, S3, S4** | tous ceux qui ont P2 |
| B2 | {P2, P4} | **S1, S4** | P2 **et** P4 |
| B3 | {P1, P2, P4} | **S1** | seul S1 a les trois |
| B4 | {P2, P5} | **vide** | personne n'a P5 |

**Exemple « technologies »** : *List the name of students doing a project in
all technologies.*

**∏<sub>Name, Technology</sub>(Student) ÷ ∏<sub>Technology</sub>(Project)** →
**Meet** (seul à avoir .NET, PHP, iPhone **et** Android ; Suresh n'a pas PHP).

> On **projette avant** de diviser : Student contient aussi RNo et Project
> contient TID. Sans projection, les attributs de Project ne seraient pas un
> sous-ensemble de ceux de Student.

## 7. Rename Operator ρ

| | |
|---|---|
| **Symbol** | **ρ** (rho) |
| **Operation** | renomme la **relation de sortie** et/ou ses **attributs** ; la relation **d'origine n'est pas modifiée** |

| Forme | Effet | Exemple (slides) |
|---|---|---|
| **ρ<sub>x</sub>(E)** | renomme la **relation** E en x | **ρ<sub>Person</sub>(Student)** |
| **ρ<sub>A1, …, An</sub>(E)** | renomme les **attributs** | **ρ<sub>(RollNo, StudentName, SPI)</sub>(Student)** |
| **ρ<sub>x(A1, …, An)</sub>(E)** | renomme **les deux** | **ρ<sub>Person(RollNo, StudentName)</sub>(∏<sub>RNo, Name</sub>(Student))** |
| **ρ<sub>new / old</sub>(E)** | renomme **un seul** attribut | **ρ<sub>StudentName / Name</sub>(Student)** |

Équivalent SQL : **`AS`** (`SELECT Name AS StudentName FROM Student AS
Person`).

### Exemple clé : le maximum sans fonction d'agrégat

*Find out maximum CPI from student table* (CPI = 8, 9, 7). Idée : un CPI est
le **maximum** s'il n'est **plus petit qu'aucun** autre. On compare la table
**à elle-même**, d'où le besoin de **ρ** (deux copies A et B).

```flowchart
{
  "title": "Maximum CPI en 4 étapes : on retire de tous les CPI ceux qui sont plus petits qu'un autre.",
  "nodes": [
    { "id": "s1", "kind": "process", "label": "Step 1 : ρA(Student) × ρB(Student)\n3 × 3 = 9 paires" },
    { "id": "s2", "kind": "process", "label": "Step 2 : σ A.CPI < B.CPI\n(8<9), (7<8), (7<9)" },
    { "id": "s3", "kind": "process", "label": "Step 3 : ∏ A.CPI\n→ {8, 7} : ceux qui ne sont PAS le max" },
    { "id": "s4", "kind": "process", "label": "Step 4 : ∏ CPI(Student) − Step 3\n{8, 9, 7} − {8, 7}" },
    { "id": "e", "kind": "end", "label": "Résultat : 9" }
  ],
  "edges": [ { "from": "s1", "to": "s2" }, { "from": "s2", "to": "s3" }, { "from": "s3", "to": "s4" }, { "from": "s4", "to": "e" } ]
}
```

**Expression complète :** **∏<sub>CPI</sub>(Student) − ∏<sub>A.CPI</sub>(σ<sub>A.CPI
< B.CPI</sub>(ρ<sub>A</sub>(Student) × ρ<sub>B</sub>(Student)))**

> **Variante :** pour le **minimum**, on garde les CPI qui ne sont **plus
> grands** qu'aucun autre : même expression avec **A.CPI > B.CPI**.

## 8. Aggregate Functions 𝒢

| | |
|---|---|
| **Symbol** | **𝒢** (aussi écrit **g**, ou **γ** dans d'autres livres) |
| **Notation** | **𝒢<sub>fonction(colonne), fonction(colonne), …</sub>(Relation)** |
| **Operation** | prend **plusieurs valeurs** en entrée et renvoie **une seule valeur** |

| Fonction | Renvoie |
|---|---|
| **sum** | la **somme** des valeurs d'une colonne |
| **max** | la valeur **maximale** |
| **min** | la valeur **minimale** |
| **avg** | la **moyenne** |
| **count** | le **nombre** de valeurs |

Sur Student (9 étudiants, CPI = 9, 8, 7, 8, 8, 7, 9, 8, 9) :

| Question | Algèbre | Résultat |
|---|---|---|
| somme des CPI | **𝒢<sub>sum(CPI)</sub>(Student)** | **73** |
| CPI max et min | **𝒢<sub>max(CPI), min(CPI)</sub>(Student)** | **9** et **7** |
| nombre d'étudiants | **𝒢<sub>count(Rno)</sub>(Student)** | **9** |
| moyenne des CPI | **𝒢<sub>avg(CPI)</sub>(Student)** | 73 / 9 ≈ **8.11** |

Équivalent SQL : `SELECT SUM(CPI), MAX(CPI), MIN(CPI), AVG(CPI), COUNT(Rno)
FROM Student;`

## 9. Exercice de synthèse : Employee / Works / Company / Managers

Schéma : **Employee** (person-name, street, **city**), **Works** (person-name,
company-name, salary), **Company** (company-name, **city**), **Managers**
(person-name, manager-name).

```diagram
{
  "title": "Les 4 relations. Attention : 'city' existe dans Employee (ville où il habite) ET dans Company (ville de l'entreprise).",
  "nodes": [
    { "id": "e", "x": 150, "y": 50, "w": 260, "label": "Employee (person-name, street, city)", "tone": "sky", "filled": true, "size": 11 },
    { "id": "w", "x": 560, "y": 50, "w": 280, "label": "Works (person-name, company-name, salary)", "tone": "amber", "filled": true, "size": 11 },
    { "id": "c", "x": 560, "y": 200, "w": 230, "label": "Company (company-name, city)", "tone": "emerald", "filled": true, "size": 11 },
    { "id": "m", "x": 150, "y": 200, "w": 260, "label": "Managers (person-name, manager-name)", "tone": "violet", "filled": true, "size": 11 }
  ],
  "edges": [
    { "from": "e", "to": "w", "arrow": "none", "label": "person-name" },
    { "from": "w", "to": "c", "arrow": "none", "label": "company-name" },
    { "from": "e", "to": "m", "arrow": "none", "label": "person-name" },
    { "from": "e", "to": "c", "arrow": "none", "dashed": true, "label": "city !" }
  ]
}
```

| # | Question | Algèbre (corrigé proposé) |
|---|---|---|
| 1 | noms des employés qui travaillent pour **« TCS »** | **∏<sub>person-name</sub>(σ<sub>company-name='TCS'</sub>(Works))** |
| 2 | noms et **villes** des employés de **« Infosys »** | **∏<sub>person-name, city</sub>(σ<sub>company-name='Infosys'</sub>(Employee ⋈ Works))** |
| 3 | noms, rue et ville des employés de **« ITC »** gagnant **plus de 10 000** | **∏<sub>person-name, street, city</sub>(σ<sub>company-name='ITC' ∧ salary>10000</sub>(Employee ⋈ Works))** |
| 4 | employés qui **habitent dans la même ville** que leur entreprise | **∏<sub>person-name</sub>(Employee ⋈ Works ⋈ Company)** : la natural join égalise **city** automatiquement |
| 5 | employés de **« TCS »** gagnant **plus de 25 000 et moins de 40 000** | **∏<sub>person-name</sub>(σ<sub>company-name='TCS' ∧ salary>25000 ∧ salary<40000</sub>(Works))** |
| 6 | employés dont le manager est **« Ajay Patel »** et le salaire **> 50 000** | **∏<sub>person-name</sub>(σ<sub>manager-name='Ajay Patel' ∧ salary>50000</sub>(Works ⋈ Managers))** |
| 7 | nom, rue, ville, entreprise, salaire et manager des employés **habitant à « Rajkot »** et **travaillant à « Ahmedabad »** | **∏<sub>person-name, street, city, company-name, salary, manager-name</sub>(σ<sub>city='Rajkot' ∧ ccity='Ahmedabad'</sub>(Employee ⋈ Works ⋈ Managers ⋈ ρ<sub>(company-name, ccity)</sub>(Company)))** |
| 8 | salaire **max, min et moyen** | **𝒢<sub>max(salary), min(salary), avg(salary)</sub>(Works)** |
| 9 | **nombre total** d'employés | **𝒢<sub>count(person-name)</sub>(Employee)** |

> **Le piège « city » (n° 4 et 7) :** Employee.city et Company.city portent
> le **même nom**. Une natural join les rend **égales** :
> - n° 4 : c'est **exactement** ce qu'on veut (même ville) ;
> - n° 7 : c'est **faux** (Rajkot ≠ Ahmedabad, il ne resterait aucune ligne).
>   On **renomme** d'abord la ville de Company avec **ρ** pour casser
>   l'égalité.

---

## Pièges d'exam

- **×** : tuples **multipliés** (n1 × n2), attributs **additionnés** ; aucune
  condition, lignes incohérentes incluses.
- **⋈** = × + garder les égalités sur l'attribut commun + supprimer la
  colonne doublon ; **pas d'attribut commun = pas de natural join**.
- Une natural join égalise **tous** les attributs de même nom (Did !).
- Outer join : les lignes sans correspondance reçoivent **NULL** ;
  **left** = tout le gauche, **right** = tout le droit, **full** = tout.
- R1 ⟕ R2 ≡ R2 ⟖ R1.
- Requête multi-tables : **joindre → σ → ∏**.
- **∪ ∩ −** : **union compatible** (même nombre de colonnes, mêmes types) ;
  sinon **projeter** d'abord. Les **noms** de colonnes peuvent différer.
- **∪ et ∩ commutatifs**, **− pas** (Customer − Employee ≠ Employee −
  Customer).
- Deux tuples sont égaux seulement si **toutes** leurs valeurs le sont :
  (2, Suresh, 20000) ≠ (2, Suresh, 8000).
- **∪ supprime les doublons** (Suresh une seule fois).
- **÷** = « **pour tous / all** » ; attributs du résultat = R1 − R2 ;
  projeter avant de diviser.
- **ρ** ne modifie **pas** la relation d'origine ; indispensable pour
  comparer une table **à elle-même** (max sans agrégat).
- **𝒢** : sum, max, min, avg, count → **une valeur** par fonction.
- Natural join et attributs **homonymes** (city !) : renommer avec ρ si
  l'égalité n'est pas voulue.

## À retenir

- R1 × R2 : attributs R1 + R2, tuples R1 × R2 ; `Relation.attribut` pour
  lever l'ambiguïté.
- R1 ⋈ R2 : 3 étapes (×, filtre, colonne doublon).
- ⟕ ⟖ ⟗ : NULL pour les lignes sans correspondance.
- Forme type : **∏<sub>colonnes</sub>(σ<sub>condition</sub>(T1 ⋈ T2 ⋈ …))**.
- ∪ (UNION), ∩ (INTERSECT), − (EXCEPT) : union compatible.
- R1 ÷ R2 : « associé à tous les tuples de R2 ».
- ρ<sub>x(A1…An)</sub>(E) : renommer ; max = ∏<sub>CPI</sub>(S) −
  ∏<sub>A.CPI</sub>(σ<sub>A.CPI<B.CPI</sub>(ρ<sub>A</sub>(S) × ρ<sub>B</sub>(S))).
- 𝒢<sub>sum/max/min/avg/count(col)</sub>(R).
