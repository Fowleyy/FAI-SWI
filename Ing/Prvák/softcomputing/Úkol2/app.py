
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.model_selection import StratifiedKFold
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import accuracy_score, confusion_matrix


# Priprava vstupnich dat
pocasi = pd.read_csv("weatherAUS.csv")

sloupce = [
    "MinTemp", "MaxTemp", "Rainfall", "WindGustSpeed",
    "Humidity9am", "Humidity3pm", "Pressure9am",
    "Pressure3pm", "Temp9am", "Temp3pm"
]

pocasi = pocasi.dropna(subset=["RainTomorrow"])
pocasi = pocasi.dropna(subset=sloupce + ["RainTomorrow"])

vstupy = pocasi[sloupce]
vystup = pocasi["RainTomorrow"].replace({"No": 0, "Yes": 1}).astype(int)

print("ANALYZA POCASI")
print("-" * 35)
print(f"Pocet zaznamu: {len(pocasi)}")
print(f"Pocet vstupnich atributu: {len(sloupce)}")
print("Pocet pripadu podle vysledku:")
print(vystup.value_counts().rename(index={0: "Bez deste", 1: "Dest"}))


# Nastaveni krizove validace a klasifikatoru
rozdeleni = StratifiedKFold(
    n_splits=10,
    shuffle=True,
    random_state=42
)

klasifikatory = [
    ("Gaussian Naive Bayes", GaussianNB()),
    ("K-Nearest Neighbours", KNeighborsClassifier(n_neighbors=5))
]

vysledky = {}


for nazev, algoritmus in klasifikatory:
    presnosti = []
    souhrn_matice = np.zeros((2, 2), dtype=int)

    print(f"\nVyhodnocuji metodu: {nazev}")

    for cislo, (trenovaci, testovaci) in enumerate(
        rozdeleni.split(vstupy, vystup), start=1
    ):
        tren_data = vstupy.iloc[trenovaci]
        test_data = vstupy.iloc[testovaci]

        tren_cil = vystup.iloc[trenovaci]
        test_cil = vystup.iloc[testovaci]

        # U KNN je potreba sjednotit meritka jednotlivych atributu
        if isinstance(algoritmus, KNeighborsClassifier):
            uprava = StandardScaler()
            tren_data = uprava.fit_transform(tren_data)
            test_data = uprava.transform(test_data)

        algoritmus.fit(tren_data, tren_cil)
        odhad = algoritmus.predict(test_data)

        presnost = accuracy_score(test_cil, odhad)
        presnosti.append(presnost)

        souhrn_matice += confusion_matrix(
            test_cil,
            odhad,
            labels=[0, 1]
        )

        print(f"  Sada {cislo:2d}: presnost {presnost * 100:.2f} %")

    vysledky[nazev] = {
        "prumer": np.mean(presnosti),
        "odchylka": np.std(presnosti),
        "matice": souhrn_matice
    }



print("SROVNANI KLASIFIKATORU")

for nazev, udaje in vysledky.items():
    print(f"\n{nazev}")
    print(f"Prumerna presnost: {udaje['prumer'] * 100:.2f} %")
    print(f"Smerodatna odchylka: {udaje['odchylka'] * 100:.2f} %")


nastaveni_grafu = {
    "Gaussian Naive Bayes": ("Blues", "gnb_confusion_matrix.png"),
    "K-Nearest Neighbours": ("Greens", "knn_confusion_matrix.png")
}

for nazev, udaje in vysledky.items():
    barva, soubor = nastaveni_grafu[nazev]

    plt.figure(figsize=(7, 5))

    sns.heatmap(
        udaje["matice"],
        annot=True,
        fmt="d",
        cmap=barva,
        xticklabels=["Bez deste", "Dest"],
        yticklabels=["Bez deste", "Dest"],
        linewidths=0.5
    )

    plt.title(f"Vysledky klasifikace: {nazev}")
    plt.xlabel("Odhadovana trida")
    plt.ylabel("Skutecna trida")
    plt.tight_layout()
    plt.savefig(soubor, dpi=300, bbox_inches="tight")
    plt.close()

