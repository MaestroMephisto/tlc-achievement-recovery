# Contributing · Come contribuire

## English

Start with [Support](SUPPORT.md) to share a result, report a bug or propose a change. Follow the [code of conduct](CODE_OF_CONDUCT.md). Report [security issues](SECURITY.md) privately.

For a recovery test, use one report per objective and platform. Update the same issue if you learn more about that attempt. Describe the starting state, method and next in-game action. Check the platform before claiming an unlock. A ZIP that opens and a save that loads are useful separate observations.

For a pull request, keep the change focused, explain what players will see and link related reports. Use synthetic fixtures only. Keep the original save untouched and processing local. For shared repair logic, check Python and browser behavior against the same case. For interface changes, review the five languages and mention any translation gaps.

## Italiano

Parti da [Assistenza](SUPPORT.md) per condividere un risultato, segnalare un bug o proporre una modifica. Rispetta il [codice di condotta](CODE_OF_CONDUCT.md). Segnala i [problemi di sicurezza](SECURITY.md) in privato.

Per le prove di recupero, invia una segnalazione per obiettivo e piattaforma. Aggiorna la stessa issue se scopri altro su quel tentativo. Descrivi la situazione iniziale, il metodo e l’azione successiva nel gioco. Verifica lo sblocco sulla piattaforma. Anche l’apertura dello ZIP e il caricamento dello slot sono osservazioni utili e distinte.

In una pull request limita le modifiche a un argomento, spiega cosa cambia per chi gioca e collega le segnalazioni pertinenti. Usa solo dati simulati nei test. Preserva il salvataggio originale e l’elaborazione locale. Per le procedure condivise, verifica lo stesso caso in Python e nel browser. Per l’interfaccia, controlla le cinque lingue e segnala eventuali traduzioni mancanti.

## Checks · Verifiche

From the repository root with Python 3.11–3.14 · Dalla cartella del progetto con Python 3.11–3.14

```sh
python -m unittest discover -s tests -v
```

For web changes with Node.js 24 · Per modifiche al sito con Node.js 24

```sh
cd web
npm ci
npm run typecheck
npm run lint
npm test
npm run test:regression
npm run build
npm run check:dist
```

[Full checks and browser tests · Verifiche complete e test nel browser](docs/TECHNICAL.md#build-and-verification)
