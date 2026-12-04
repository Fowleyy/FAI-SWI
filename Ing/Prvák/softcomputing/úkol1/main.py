import matplotlib.pyplot as plt
import numpy as np
import pandas as pd


df = pd.read_csv('vgsales.csv')

# úkol 1

df_1990_2000 = df[(df['Year'] >= 1990) & (df['Year'] < 2000)]
genre_counts = df_1990_2000['Genre'].value_counts()

plt.figure(figsize=(10, 5))
genre_counts.plot(kind='bar', color='skyblue', edgecolor='black')
plt.title('Četnosti žánrů her v letech 1990–1999 (obr. 1)')
plt.xlabel('Žánr')
plt.ylabel('Počet her')
plt.xticks(rotation=45)
plt.tight_layout()
plt.show()

print('Počty her podle žánrů (1990–1999):')
print(genre_counts.to_string())


# úkol 2

corr_na_eu = df['NA_Sales'].corr(df['EU_Sales'])
print(f'\n2. Korelační koeficient (NA vs. EU): {corr_na_eu:.6f}')


# úkol 3
years = range(1985, 2011)
yearly_corrs = []

for yr in years:
    df_yr = df[df['Year'] == yr]
    corr = df_yr['NA_Sales'].corr(df_yr['EU_Sales'])
    yearly_corrs.append(corr)

plt.figure(figsize=(10, 5))
plt.plot(
    years, yearly_corrs, marker='o', color='crimson', linewidth=2, label='NA vs EU'
)
plt.title('Vývoj korelačního koeficientu NA vs. EU (1985–2010) (obr. 2)')
plt.xlabel('Rok')
plt.ylabel('Korelační koeficient')
plt.grid(True, linestyle='--', alpha=0.6)
plt.tight_layout()
plt.show()


# úkol 4
df_sports = df[df['Genre'] == 'Sports'].copy()
df_sports['Diff'] = df_sports['NA_Sales'] - df_sports['EU_Sales']

min_val = df_sports['Diff'].min()
max_val = df_sports['Diff'].max()
mean_val = df_sports['Diff'].mean()
std_val = df_sports['Diff'].std()

min_game = df_sports[df_sports['Diff'] == min_val]['Name'].values[0]
max_game = df_sports[df_sports['Diff'] == max_val]['Name'].values[0]

print('\nStatistiky rozdílu prodejů (NA_Sales - EU_Sales) pro žánr "Sports":')
print(f'   - Minimum: {min_val:.2f} (Hra: {min_game})')
print(f'   - Maximum: {max_val:.2f} (Hra: {max_game})')
print(f'   - Průměr: {mean_val:.6f}')
print(f'   - Směrodatná odchylka: {std_val:.6f}')


plt.figure(figsize=(10, 5))
plt.hist(
    df_sports['Diff'],
    bins=40,
    color='darkorange',
    edgecolor='black',
    alpha=0.8,
)
plt.axvline(
    mean_val,
    color='red',
    linestyle='dashed',
    linewidth=2,
    label=f'Průměr ({mean_val:.2f})',
)
plt.title('Rozdělení rozdílu prodejů NA - EU pro žánr "Sports"')
plt.xlabel('Rozdíl prodejů v milionech kusů (NA - EU)')
plt.ylabel('Počet her')
plt.legend()
plt.tight_layout()
plt.show()


# úkol 5


top10_pub = (
    df.groupby('Publisher')['Global_Sales']
    .sum()
    .sort_values(ascending=False)
    .head(10)
)

plt.figure(figsize=(10, 5))
top10_pub.plot(kind='barh', color='teal')
plt.title('Top 10 herních vydavatelů podle celosvětových prodejů')
plt.xlabel('Celkové prodeje (v milionech kusů)')
plt.ylabel('Vydavatel')
plt.gca().invert_yaxis()
plt.tight_layout()
plt.show()


regional_sales = (
    df[(df['Year'] >= 2000) & (df['Year'] <= 2015)]
    .groupby('Year')[['NA_Sales', 'EU_Sales', 'JP_Sales']]
    .sum()
)

plt.figure(figsize=(10, 5))
plt.plot(
    regional_sales.index,
    regional_sales['NA_Sales'],
    label='Severní Amerika (NA)',
    linewidth=2,
)
plt.plot(
    regional_sales.index,
    regional_sales['EU_Sales'],
    label='Evropa (EU)',
    linewidth=2,
)
plt.plot(
    regional_sales.index,
    regional_sales['JP_Sales'],
    label='Japonsko (JP)',
    linewidth=2,
)
plt.title('Vývoj celkových prodejů v regionech (2000–2015)')
plt.xlabel('Rok')
plt.ylabel('Prodeje (v milionech kusů)')
plt.grid(True, linestyle='--', alpha=0.5)
plt.legend()
plt.tight_layout()
plt.show()


top5_jp = (
    df.groupby('Platform')['JP_Sales']
    .sum()
    .sort_values(ascending=False)
    .head(5)
)

plt.figure(figsize=(8, 5))
top5_jp.plot(kind='bar', color='mediumpurple', edgecolor='black')
plt.title('Top 5 nejúspěšnějších platforem na japonském trhu (JP_Sales)')
plt.xlabel('Platforma')
plt.ylabel('Celkové prodeje (v milionech kusů)')
plt.xticks(rotation=0)
plt.tight_layout()
plt.show()