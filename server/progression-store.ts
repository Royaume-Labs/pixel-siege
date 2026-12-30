/*
 * The progression of the store in PostgreSQL: the XP and the prestiges of a
 * player, the boosts, the finishes of shot, the classes and the returns to a
 * wave, with the shop orders whose answer is missing. A part of
 * `postgres-store.ts`.
 */
import { and, eq, sql } from "drizzle-orm"
import type { BoostId } from "@/game/data/boosts"
import type { Tunes } from "@/game/data/stations"
import type { AttachmentLoadout } from "@/game/weapons/attachments"
import { MAX_SKIN_ROWS, type GameStore } from "./game-store.ts"
import { attachments, finishes, playerBoostRunning, playerBoosts, playerClasses, playersProgress, shopOrders, waveReplays, wornFinishes } from "./schema.ts"
import { greatest, type StoreContext } from "./store-tools.ts"

type Progression = Pick<
  GameStore,
  | "progress"
  | "saveProgress"
  | "boosts"
  | "addBoost"
  | "boostRunning"
  | "startBoost"
  | "endBoost"
  | "finishes"
  | "saveFinish"
  | "wornFinish"
  | "wearFinish"
  | "attachments"
  | "ownAttachment"
  | "classes"
  | "saveClass"
  | "replayWave"
  | "shopOrder"
  | "shopRememberOrder"
  | "shopForgetOrder"
>

const weaponOf = (id: string, rarity: number, tunes: string, mounted: string) => ({
  id,
  rarity,
  tunes: JSON.parse(tunes) as Tunes,
  attachments: JSON.parse(mounted) as AttachmentLoadout,
})

const tunesText = (weapon: { tunes: Tunes }) => JSON.stringify(weapon.tunes)

const attachmentsText = (weapon: { attachments: AttachmentLoadout }) => JSON.stringify(weapon.attachments)

export const progressionStore = ({ db, alone, write }: StoreContext): Progression => {
  return {
    progress: (player) =>
      alone(async () => {
        const row = (
          await db
            .select({
              xp: playersProgress.xp,
              prestiges: playersProgress.prestiges,
              xpTodayDay: playersProgress.xpTodayDay,
              xpToday: playersProgress.xpToday,
              converted: playersProgress.converted,
              classSlot: playersProgress.classSlot,
              reached: playersProgress.reached,
            })
            .from(playersProgress)
            .where(eq(playersProgress.player, player))
        )[0]

        return row ? { ...row, converted: Boolean(row.converted) } : null
      }),
    saveProgress: (player, row) =>
      write(() =>
        db
          .insert(playersProgress)
          .values({ player, ...row, converted: Number(row.converted) })
          .onConflictDoUpdate({
            target: playersProgress.player,
            set: {
              xp: row.xp,
              prestiges: row.prestiges,
              xpTodayDay: row.xpTodayDay,
              xpToday: row.xpToday,
              converted: greatest(playersProgress.converted, Number(row.converted)),
              classSlot: row.classSlot,
              // A wave cleared is never un-cleared, whatever comes.
              reached: greatest(playersProgress.reached, row.reached),
            },
          }),
      ),
    boosts: (player) =>
      alone(async () =>
        (await db.select({ id: playerBoosts.boost, count: playerBoosts.count }).from(playerBoosts).where(eq(playerBoosts.player, player))).map((row) => ({
          ...row,
          id: row.id as BoostId,
        })),
      ),
    addBoost: (player, boost, count) =>
      write(async () => {
        const left = await db
          .insert(playerBoosts)
          .values({ player, boost, count })
          .onConflictDoUpdate({
            target: [playerBoosts.player, playerBoosts.boost],
            set: { count: sql`${playerBoosts.count} + ${count}` },
          })
          .returning({ count: playerBoosts.count })

        if (left[0]!.count <= 0) await db.delete(playerBoosts).where(and(eq(playerBoosts.player, player), eq(playerBoosts.boost, boost)))
      }),
    boostRunning: (player) =>
      alone(async () => {
        const row = (
          await db
            .select({ boost: playerBoostRunning.boost, endsAt: playerBoostRunning.endsAt })
            .from(playerBoostRunning)
            .where(eq(playerBoostRunning.player, player))
        )[0]

        return row ? { boost: row.boost as BoostId, endsAt: row.endsAt } : null
      }),
    startBoost: (player, boost, endsAt) =>
      write(() =>
        db.insert(playerBoostRunning).values({ player, boost, endsAt }).onConflictDoUpdate({
          target: playerBoostRunning.player,
          set: { boost, endsAt },
        }),
      ),
    endBoost: (player) => write(() => db.delete(playerBoostRunning).where(eq(playerBoostRunning.player, player))),
    finishes: (player, currency) =>
      alone(async () =>
        (
          await db
            .select({ finish: finishes.finish, price: finishes.price, transaction: finishes.transaction, owned: finishes.owned })
            .from(finishes)
            .where(and(eq(finishes.player, player), eq(finishes.currency, currency)))
        ).map(({ owned, ...row }) => ({ ...row, owned: Boolean(owned) })),
      ),
    saveFinish: (player, currency, { finish, price, transaction, owned }) =>
      alone(async () => {
        // A payment already sent can always be finished.
        const pending = await db.$count(finishes, and(eq(finishes.player, player), eq(finishes.currency, currency), eq(finishes.finish, finish)))

        if (pending === 0 && (await db.$count(finishes)) >= MAX_SKIN_ROWS) return false

        await db
          .insert(finishes)
          .values({ player, currency, finish, price, transaction, owned: Number(owned) })
          .onConflictDoUpdate({
            target: [finishes.player, finishes.currency, finishes.finish],
            set: { price, transaction, owned: greatest(finishes.owned, Number(owned)) },
          })
        return true
      }),
    wornFinish: (player) =>
      alone(async () => (await db.select({ finish: wornFinishes.finish }).from(wornFinishes).where(eq(wornFinishes.player, player)))[0]?.finish ?? null),
    wearFinish: (player, finish) =>
      finish === null
        ? write(() => db.delete(wornFinishes).where(eq(wornFinishes.player, player)))
        : write(() =>
            db.insert(wornFinishes).values({ player, finish }).onConflictDoUpdate({
              target: wornFinishes.player,
              set: { finish },
            }),
          ),
    classes: (player) =>
      alone(async () =>
        (
          await db
            .select({
              slot: playerClasses.slot,
              name: playerClasses.name,
              main: playerClasses.main,
              mainRarity: playerClasses.mainRarity,
              mainTunes: playerClasses.mainTunes,
              mainAttachments: playerClasses.mainAttachments,
              side: playerClasses.side,
              sideRarity: playerClasses.sideRarity,
              sideTunes: playerClasses.sideTunes,
              sideAttachments: playerClasses.sideAttachments,
            })
            .from(playerClasses)
            .where(eq(playerClasses.player, player))
            .orderBy(playerClasses.slot)
        ).map(({ slot, name, main, mainRarity, mainTunes, mainAttachments, side, sideRarity, sideTunes, sideAttachments }) => ({
          slot,
          name,
          main: weaponOf(main, mainRarity, mainTunes, mainAttachments),
          side: weaponOf(side, sideRarity, sideTunes, sideAttachments),
        })),
      ),
    saveClass: (player, { slot, name, main, side }) =>
      write(() =>
        db
          .insert(playerClasses)
          .values({
            player,
            slot,
            name,
            main: main.id,
            mainRarity: main.rarity,
            mainTunes: tunesText(main),
            mainAttachments: attachmentsText(main),
            side: side.id,
            sideRarity: side.rarity,
            sideTunes: tunesText(side),
            sideAttachments: attachmentsText(side),
          })
          .onConflictDoUpdate({
            target: [playerClasses.player, playerClasses.slot],
            set: {
              name,
              main: main.id,
              mainRarity: main.rarity,
              mainTunes: tunesText(main),
              mainAttachments: attachmentsText(main),
              side: side.id,
              sideRarity: side.rarity,
              sideTunes: tunesText(side),
              sideAttachments: attachmentsText(side),
            },
          }),
      ),
    attachments: (player, currency) =>
      alone(async () =>
        (
          await db
            .select({ attachment: attachments.attachment, price: attachments.price, transaction: attachments.transaction, owned: attachments.owned })
            .from(attachments)
            .where(and(eq(attachments.player, player), eq(attachments.currency, currency)))
        ).map(({ owned, ...row }) => ({ ...row, owned: Boolean(owned) })),
      ),
    // A payment already sent can always be finished.
    ownAttachment: (player, currency, { attachment, price, transaction, owned }) =>
      alone(async () => {
        const pending = await db.$count(
          attachments,
          and(eq(attachments.player, player), eq(attachments.currency, currency), eq(attachments.attachment, attachment)),
        )

        if (pending === 0 && (await db.$count(attachments)) >= MAX_SKIN_ROWS) return false

        await db
          .insert(attachments)
          .values({ player, currency, attachment, price, transaction, owned: Number(owned) })
          .onConflictDoUpdate({
            target: [attachments.player, attachments.currency, attachments.attachment],
            set: { price, transaction, owned: greatest(attachments.owned, Number(owned)) },
          })
        return true
      }),
    replayWave: (player, wave) =>
      alone(
        async () =>
          (
            await db
              .insert(waveReplays)
              .values({ player, wave, replays: 1 })
              .onConflictDoUpdate({
                target: [waveReplays.player, waveReplays.wave],
                set: { replays: sql`${waveReplays.replays} + 1` },
              })
              .returning({ replays: waveReplays.replays })
          )[0]!.replays,
      ),
    shopOrder: (player) =>
      alone(
        async () =>
          (await db.select({ key: shopOrders.key, transaction: shopOrders.transaction }).from(shopOrders).where(eq(shopOrders.player, player)))[0] ?? null,
      ),
    shopRememberOrder: (player, key, transaction) =>
      write(() =>
        db.insert(shopOrders).values({ player, key, transaction }).onConflictDoUpdate({
          target: shopOrders.player,
          set: { key, transaction },
        }),
      ),
    shopForgetOrder: (player) => write(() => db.delete(shopOrders).where(eq(shopOrders.player, player))),
  }
}
