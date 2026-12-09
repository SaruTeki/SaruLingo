# SaruLingo pour Linux — installation en terminal

Cette archive installe SaruLingo dans une version compilée d'Equicord ou de Vencord sous Linux. SaruLingo est un plugin compilé avec le mod. Il n'y a pas d'exécutable Windows dans cette archive.

## Contenu

- `install.sh` : installateur en terminal.
- `saruTranslate/` : source du plugin.
- `README-Linux.md` : ce fichier.
- `LICENSE` et `NOTICE.md` : licences.
- Le guide illustré est le fichier `Guide-SaruLingo.html` de la page de release. Il n'est pas dans cette archive.

## Prérequis

- Linux x86_64 (testé) ou arm64 (non testé).
- Discord installé. Le paquet officiel `.deb`, `.rpm` ou `.tar.gz` est recommandé.
- Le paquet Discord récent est un lanceur. Lance Discord une fois, puis ferme-le, pour télécharger l'application dans `~/.config/discord/app-*`. L'installateur détecte ce dossier automatiquement et choisit la version la plus récente s'il y en a plusieurs.
- Git, Node.js 22 ou plus récent, et pnpm. Corepack peut fournir pnpm.
- Un terminal. Discord doit être installé et pouvoir démarrer dans une session graphique.
- Les droits administrateur peuvent être nécessaires pour écrire dans `/usr/share` ou `/opt`.

Vencord ne prend pas en charge Discord installé avec Snap. Flatpak peut demander un chemin spécifique.

## Installation

```bash
tar -xzf SaruLingo-Linux-1.0.3.tar.gz
cd SaruLingo-Linux-1.0.3
chmod +x install.sh
./install.sh
```

Le script :

1. Cherche une source Equicord ou Vencord. S'il n'en trouve pas, il propose de la cloner.
2. Copie `saruTranslate` dans `src/userplugins`.
3. Installe les dépendances et compile le mod.
4. Lance `pnpm inject` avec le dossier Discord détecté. L'installateur CLI du mod patche cette installation.
5. Active SaruLingo dans les réglages du mod.

L'injection utilise l'installateur CLI upstream. Elle reste dans le terminal.

Si `pnpm inject` demande les droits administrateur, entre le mot de passe. Ne lance pas tout le script avec `sudo`.

## Options

```bash
./install.sh --help
./install.sh --mod equicord
./install.sh --mod vencord --source ~/Vencord
./install.sh --source ~/Equicord --yes
./install.sh --dry-run --source ~/Equicord
./install.sh --no-inject --source ~/Equicord
./install.sh --uninstall --source ~/Equicord
```

Options utiles :

- `--mod equicord|vencord` : choisit le mod.
- `--source DOSSIER` : utilise une source existante.
- `--clone-dir DOSSIER` : dossier de clonage si les sources manquent.
- `--discord DOSSIER` : vérifie un dossier Discord précis (application ou dossier du lanceur).
- `--language fr|en|de|es|pt-BR` : langue de l'interface du plugin.
- `--yes` : ne pose pas de question.
- `--dry-run` : affiche les actions sans modifier les fichiers.
- `--no-inject` : compile seulement. Lance `pnpm inject` plus tard.
- `--uninstall` : retire le plugin et le désactive.
- `--version` : affiche la version.

## Compiler sans injecter

Utilise `--no-inject` pour compiler sans modifier Discord. Le plugin est alors dans les sources, mais Discord ne le charge pas encore.

```bash
./install.sh --no-inject --source ~/Equicord
cd ~/Equicord
pnpm inject
```

## Après l'installation

Le script sauvegarde `resources/app.asar` de l'installation Discord détectée avant l'injection. L'installateur upstream garde aussi ses propres sauvegardes.

Après l'injection, quand le dossier Discord est connu, le script vérifie que `app.asar` a bien été remplacé par le chargeur du mod. Sinon, il s'arrête avec une erreur.

Redémarre Discord. Ouvre les réglages de SaruLingo dans Equicord ou Vencord.

Les réglages sont dans :

- `~/.config/Equicord/settings.json`
- ou `~/.config/Vencord/settings.json`

Le script sauvegarde les réglages et l'ancien plugin dans :

```text
~/.local/state/SaruLingo/backups/
```

Les journaux sont dans :

```text
~/.local/state/SaruLingo/logs/
```

## Mise à jour

Extrait la nouvelle archive et relance `./install.sh`. Le script sauvegarde l'ancien plugin et garde les réglages.

## Désinstallation

```bash
./install.sh --uninstall --source ~/Equicord
```

Le script retire `src/userplugins/saruTranslate`, recompile le mod et désactive SaruLingo. Les autres plugins restent.

## Restaurer une sauvegarde

Les sauvegardes contiennent `plugin-avant/` et les fichiers `settings-avant*.json`. Pour restaurer le plugin :

```bash
cp -a ~/.local/state/SaruLingo/backups/DATE/plugin-avant/. ~/Equicord/src/userplugins/saruTranslate/
cd ~/Equicord
pnpm build
pnpm inject
```

Pour les réglages, recopie seulement l'objet `plugins.SaruLingo` du fichier `settings-avant.json` dans le fichier de réglages actif. Ne remplace pas tout le fichier si tu as d'autres plugins.

## Dépannage

- **Discord introuvable** : avec le paquet lanceur, lance Discord une fois et ferme-le pour télécharger `~/.config/discord/app-*`. Utilise `--discord` avec le dossier qui contient `resources/app.asar`, ou laisse l'installateur du mod choisir.
- **Permission refusée** : lance seulement l'injection avec `cd DOSSIER_SOURCE && sudo pnpm inject`. Ne lance pas la compilation avec `sudo`.
- **Snap** : Discord via Snap n'est pas pris en charge. Installe Discord avec le paquet officiel.
- **Flatpak** : le chemin peut varier. Utilise `--discord` ou l'installateur du mod.
- **Plugin absent** : vérifie que `SaruLingo` est activé dans les réglages. Redémarre Discord. Vérifie que la compilation a réussi.
- **Compilation échouée** : vérifie Node.js 22+, pnpm et la connexion réseau. Lance `pnpm install --frozen-lockfile` dans la source, puis `pnpm build`.

## Limites

Le script a été testé sur Ubuntu x86_64 avec le paquet Discord officiel, sans écran (Xvfb). Le test couvre l'installation, l'injection, les réglages et la désinstallation. Une session graphique réelle n'a pas été vérifiée : ouvre Discord après l'installation pour confirmer que le plugin apparaît. Les processeurs ARM n'ont pas été testés.

Les fonds MP4 peuvent manquer du format vidéo nécessaire dans Electron sous Linux. Le WebM est plus sûr.

## Licence

SaruLingo est distribué sous GPL-3.0-or-later. Voir `LICENSE` et `NOTICE.md`.
