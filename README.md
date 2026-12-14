# Cyber Secure

## Who can publish
The writers page is not secret. Anyone who finds the address can open it, but publishing needs a GitHub token with write access to this repository.

For each writer:
1. Give them access to the repository (Settings > Collaborators).
2. They create their own token. Never share tokens.
   - Your own repository, or a repository owned by an organisation: a **fine-grained token** limited to this repository, permission **Contents: Read and write**, with an expiry date.
   - A collaborator on someone's *personal* repository cannot use a fine-grained token for it. They need a classic token with `public_repo`, which also reaches their other public repositories. To avoid that, put the repository in a free organisation.
3. Open the writers page, connect, write, publish.

A token lets its holder change any file in the repository, so only add writers you trust.

## Good to know
- Everything in a public repository is visible, including `write.html` and the edit history.
- Drafts stay in the writer's own browser and are not backed up.
- Without a token, the writers page can download `content.json`; upload it to replace the old one.
- To preview on your computer, run `python3 -m http.server` in this folder. Opening `index.html` directly does not load the articles.
