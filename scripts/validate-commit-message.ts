/* Refuses a commit whose subject is not `type(scope): description`. */
import { readFileSync } from 'node:fs'

const messageFile = process.argv[2]

if (!messageFile) {
  console.error('Usage: node scripts/validate-commit-message.ts <commit-message-file>')
  process.exit(2)
}

const message = readFileSync(messageFile, 'utf8')
const subject = message.split(/\r?\n/, 1)[0]
const conventionalCommit = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9][a-z0-9-]*\))?: .+$/

// Git writes the subject of a merge or a revert itself.
if (!/^(Merge|Revert) /.test(subject) && !conventionalCommit.test(subject)) {
  console.error(`Invalid commit message: "${subject}"`)
  console.error('Expected: type(scope): description, for example: fix(combat): keep the ammo of the last weapon')
  process.exit(1)
}
