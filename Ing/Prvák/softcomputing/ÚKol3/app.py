import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans, DBSCAN
from sklearn.metrics import silhouette_score
from sklearn.neighbors import NearestNeighbors


SOUBOR = "CC GENERAL.csv"

FEATURES = [
    "BALANCE",
    "PURCHASES",
    "CASH_ADVANCE",
    "PURCHASES_FREQUENCY",
    "CASH_ADVANCE_FREQUENCY",
    "CREDIT_LIMIT",
    "PAYMENTS",
    "PRC_FULL_PAYMENT",
]

LOG_COLUMNS = [
    "BALANCE",
    "PURCHASES",
    "CASH_ADVANCE",
    "CREDIT_LIMIT",
    "PAYMENTS",
]

RANDOM_STATE = 42
MIN_K = 2
MAX_K = 10

MIN_SAMPLES = 2 * len(FEATURES)

EPS = 1.2


print("Nacitam dataset...")
df = pd.read_csv(SOUBOR)

print(f"Pocet zaznamu: {len(df)}")
print(f"Pocet sloupcu: {len(df.columns)}")

customer_ids = df["CUST_ID"].copy()

X = df[FEATURES].copy()

X = X.replace([np.inf, -np.inf], np.nan)

X = X.fillna(X.median())

for column in LOG_COLUMNS:
    X[column] = np.log1p(X[column].clip(lower=0))

scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

print("Priprava dat dokoncena.")


print("\nVyhodnocuji K-Means...")

k_values = range(MIN_K, MAX_K + 1)
silhouette_scores = []

for k in k_values:
    model = KMeans(
        n_clusters=k,
        random_state=RANDOM_STATE,
        n_init=10
    )

    labels = model.fit_predict(X_scaled)

    score = silhouette_score(
        X_scaled,
        labels,
        sample_size=min(3000, len(X_scaled)),
        random_state=RANDOM_STATE
    )

    silhouette_scores.append(score)
    print(f"K = {k}, silhouette score = {score:.4f}")

best_k = list(k_values)[int(np.argmax(silhouette_scores))]

print(f"\nOptimalni pocet clusteru podle silhouette score: {best_k}")

plt.figure(figsize=(9, 5))
plt.plot(list(k_values), silhouette_scores, marker="o")
plt.xlabel("Pocet clusteru (K)")
plt.ylabel("Silhouette score")
plt.title("Vyber poctu clusteru pro K-Means")
plt.xticks(list(k_values))
plt.grid(True)
plt.tight_layout()
plt.savefig("kmeans_silhouette.png", dpi=150)
plt.show()

kmeans = KMeans(
    n_clusters=best_k,
    random_state=RANDOM_STATE,
    n_init=10
)

kmeans_labels = kmeans.fit_predict(X_scaled)


print("\nPripravuji k-distance graf pro DBSCAN...")

neighbors = NearestNeighbors(
    n_neighbors=MIN_SAMPLES,
    metric="euclidean"
)

neighbors.fit(X_scaled)

distances, indices = neighbors.kneighbors(X_scaled)

k_distances = np.sort(distances[:, -1])

plt.figure(figsize=(9, 5))
plt.plot(k_distances)
plt.xlabel("Datove body serazene podle vzdalenosti")
plt.ylabel(f"Vzdalenost k {MIN_SAMPLES}. sousedovi")
plt.title("DBSCAN - k-distance graf pro vyber Eps")
plt.grid(True)
plt.tight_layout()
plt.savefig("dbscan_k_distance.png", dpi=150)
plt.show()

print(f"MinPts (min_samples) = {MIN_SAMPLES}")
print(f"Nastavena hodnota Eps = {EPS}")

dbscan = DBSCAN(
    eps=EPS,
    min_samples=MIN_SAMPLES,
    metric="euclidean"
)

dbscan_labels = dbscan.fit_predict(X_scaled)


results = df.copy()
results["KMEANS_CLUSTER"] = kmeans_labels
results["DBSCAN_CLUSTER"] = dbscan_labels

results.to_csv("vysledky_clusteringu.csv", index=False)

print("\nVysledky byly ulozeny do vysledky_clusteringu.csv")


def describe_clusters(data, label_column, algorithm_name):
    print("\n" + "=" * 75)
    print(algorithm_name)
    print("=" * 75)

    counts = data[label_column].value_counts().sort_index()

    print("\nPocet zakazniku v jednotlivych skupinach:")
    print(counts.to_string())

    profile = data.groupby(label_column)[FEATURES].median().round(2)

    print("\nMedianove hodnoty atributu v jednotlivych skupinach:")
    print(profile.to_string())

    print("\nAutomaticka interpretace skupin:")

    for cluster_id, row in profile.iterrows():
        if cluster_id == -1:
            name = "Noise / extremni zakaznici"
        elif row["PURCHASES_FREQUENCY"] >= 0.7 and row["PURCHASES"] > row["CASH_ADVANCE"]:
            name = "Frequent Shoppers - casti nakupujici"
        elif row["CASH_ADVANCE"] > row["PURCHASES"]:
            name = "Cash Advance Users - uzivatele vyberu hotovosti"
        elif row["PRC_FULL_PAYMENT"] >= 0.5:
            name = "Responsible Payers - zodpovedni platci"
        elif row["PURCHASES"] < 50 and row["BALANCE"] < 100:
            name = "Inactive Users - malo aktivni uzivatele"
        else:
            name = "Regular Users - bezni uzivatele"

        print(f"Cluster {cluster_id}: {name}")

    return profile


# K-Means
kmeans_profile = describe_clusters(
    results,
    "KMEANS_CLUSTER",
    "K-MEANS"
)

# DBSCAN
dbscan_profile = describe_clusters(
    results,
    "DBSCAN_CLUSTER",
    "DBSCAN"
)

fig, axes = plt.subplots(1, 2, figsize=(13, 5))

results["KMEANS_CLUSTER"].value_counts().sort_index().plot(
    kind="bar",
    ax=axes[0]
)
axes[0].set_title("K-Means - pocet zakazniku")
axes[0].set_xlabel("Cluster")
axes[0].set_ylabel("Pocet zakazniku")

results["DBSCAN_CLUSTER"].value_counts().sort_index().plot(
    kind="bar",
    ax=axes[1]
)
axes[1].set_title("DBSCAN - pocet zakazniku")
axes[1].set_xlabel("Cluster (-1 = sum)")
axes[1].set_ylabel("Pocet zakazniku")

plt.tight_layout()
plt.savefig("velikost_clusteru.png", dpi=150)
plt.show()


print("\n" + "=" * 75)
print("SHRNUTI")
print("=" * 75)

print(f"Pouzito atributu: {len(FEATURES)}")
print(f"K-Means: optimalni K = {best_k}")
print(f"K-Means silhouette score = {max(silhouette_scores):.4f}")
print(f"DBSCAN: Eps = {EPS}, MinPts = {MIN_SAMPLES}")
print(f"DBSCAN pocet clusteru bez sumu: {len(set(dbscan_labels) - {-1})}")
print(f"DBSCAN pocet sumovych bodu: {np.sum(dbscan_labels == -1)}")

print("\nHotovo.")
