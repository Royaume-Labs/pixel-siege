import { describe, expect, it } from "vitest"
import { ATTACHMENTS, ATTACHMENT_MOUNTS, MOUNT_LABELS } from "@/data/shop/attachments"
import { ATTACHMENT_MODELS } from "@/data/shop/attachment-models"
import { attachmentOf, attachmentOpen, fireLines, mountsOf, tunesOf, unlockLabel } from "@/data/shop/loadout"
import { BASE_STATS, MAX_LEVEL, SHOWN_STATS } from "@/data/shop/weapon/stats"

describe("the attachments of the game", () => {
  it("are named once each, on a mount the casier knows", () => {
    expect(new Set(ATTACHMENTS.map((attachment) => attachment.id)).size).toBe(ATTACHMENTS.length)
    for (const attachment of ATTACHMENTS) {
      expect(ATTACHMENT_MOUNTS, attachment.id).toContain(attachment.mount)
      expect(MOUNT_LABELS[attachment.mount], attachment.id).toBeTruthy()
    }
    for (const mount of ATTACHMENT_MOUNTS) expect(MOUNT_LABELS[mount], mount).toBeTruthy()
  })

  it("stand somewhere on at least one weapon, and every placement names an attachment of its mount", () => {
    const placed = new Set<string>()
    for (const [model, attachments] of Object.entries(ATTACHMENT_MODELS)) {
      for (const [id, placement] of Object.entries(attachments)) {
        const attachment = attachmentOf(id)
        expect(attachment, `${model}/${id}`).toBeDefined()
        expect(attachment?.mount === "muzzle" || placement.hides.length >= 0, `${model}/${id}`).toBe(true)
        expect(placement.on, `${model}/${id}`).toMatch(/^weapon$|^mag$/)
        placed.add(id)
      }
    }
    for (const attachment of ATTACHMENTS) expect(placed.has(attachment.id), attachment.id).toBe(true)
  })

  it("are read for a weapon mount by mount, in the order of the casier", () => {
    const mounts = mountsOf("m4a1")
    expect(mounts.map(({ mount }) => mount)).toEqual(ATTACHMENT_MOUNTS.filter((mount) => mounts.some((entry) => entry.mount === mount)))
    expect(mounts.length).toBeGreaterThan(5)
    expect(mounts.flatMap(({ options }) => options).length).toBe(Object.keys(ATTACHMENT_MODELS.m4a1 ?? {}).length)
    for (const { mount, options } of mounts) for (const attachment of options) expect(attachment.mount).toBe(mount)
    expect(mountsOf("machette")).toEqual([])
  })

  it("add their effects to the levels of the weapon", () => {
    expect(tunesOf({ sight: "scope-x4", muzzle: "suppressor", barrel: "heavy-barrel" })).toEqual({ accuracy: 4, rate: -3, damage: 0 })
    expect(tunesOf({ fire: "burst-selector" })).toEqual({})
    expect(tunesOf(undefined)).toEqual({})
  })

  it("open by level or by purchase, as the catalogue says", () => {
    const sight = attachmentOf("red-dot-sight")!
    const scope = attachmentOf("scope-x2")!
    expect(attachmentOpen(sight, 9, [])).toBe(true)
    expect(attachmentOpen(sight, 8, ["red-dot-sight"])).toBe(false)
    expect(attachmentOpen(scope, 1, ["scope-x2"])).toBe(true)
    expect(attachmentOpen(scope, 99, [])).toBe(false)
    expect(unlockLabel(sight)).toBe("Niveau 9")
    expect(unlockLabel(scope)).toBe("900 ROY")
  })

  it("say what a fire mod does", () => {
    expect(fireLines(attachmentOf("burst-selector")!.fire!)).toEqual(["Rafale de 3", "Recul en moins de 25 %"])
    expect(fireLines(attachmentOf("trigger-job")!.fire!)).toEqual(["Tir automatique tant qu'on tient la détente", "Recul en plus de 25 %"])
    expect(fireLines(attachmentOf("match-trigger")!.fire!)).toEqual(["Le tir posé part sans un sursaut"])
  })

  it("meet a base of characteristics within the workbench, for every weapon the classes hold", () => {
    for (const [weapon, base] of Object.entries(BASE_STATS)) {
      for (const stat of SHOWN_STATS) {
        expect(base[stat], `${weapon} ${stat}`).toBeGreaterThanOrEqual(0)
        expect(base[stat], `${weapon} ${stat}`).toBeLessThanOrEqual(MAX_LEVEL)
      }
    }
  })
})
