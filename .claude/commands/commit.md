## What This Command Does

1. Checks which files are staged with `git status`
2. If 0 files are staged, let the user add them manually
3. Performs a `git diff` to understand what changes are being committed
4. Analyzes the diff to determine if multiple distinct logical changes are present
5. If multiple distinct changes are detected, suggests breaking the commit into multiple smaller commits
6. For each commit (or the single commit if not split), creates a commit message using husky conventional commit format


## Guidelines for Splitting Commits

Split commits when:
1. Changes touch unrelated concerns (e.g. a new tool + a prompt fix)
2. Different change types are mixed (feat + refactor)
3. Changes would be easier to review separately

## Commit Message Format

```
<type>(<scope>): <short description>
```

- `type`: `feat`, `fix`, `refactor`, `chore`, `docs`, `test`, `ci`
- `scope`: the module, area, or feature being changed (e.g. `dashboard`, `scan`, `evaluate`, `tracker`, `config`)
- Description: lowercase, imperative, no period

- No Claude co-author footer

## Examples

New feature:
```
feat(scan): add Product Hunt as a discovery source
```

Bug fix:
```
fix(dashboard): show dates in pipeline list
```

Refactor with no behaviour change:
```
refactor(evaluate): extract scoring logic into helpers
```

Docs or config only:
```
docs(readme): update setup instructions
```

Multiple categories in one diff — suggest splitting:
```
Suggested commits:
1. feat(scan): add GitHub trending as a source
2. fix(tracker): correct duplicate entry check
```
