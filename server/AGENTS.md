# Rules for the server

They add to the root `AGENTS.md`.

- The server alone decides a level, a price, a class, a save: the client only names what it wants, never what it costs, what it holds, nor what it may buy.
- Every payment goes through the bank (`bank.ts`): one purchase at a time for a player, nothing drawn nor given before the bank says `paid`. Never read nor move a balance outside the bank.
- The store runs one query at a time, through its queue: a counter of the game lives in `postgres-counters.ts` and is reached nowhere else. Never query the database outside the store.
- The bot's cards are built from the blocks of `discord-v2.ts`, with the Components V2 flag: never an embed.
- The server logs through `log.ts`, never `console`.
- A body is read through `readBody` (`route-scaffold.ts`), capped as it is: never a raw `JSON.parse` of a request.

Add an API: a `create<Name>Api` factory in its own file, taking `createBurst`, `createQueue`, `playerOf` and `replyWith` from `route-scaffold.ts`; wired in `compose.ts`, in the order of its routes, behind the sign-in unless anyone may call it; its refusals answered as the others answer theirs.
