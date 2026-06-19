# vigilantmarks_staff_alerts

FiveM staff alert resource for Vigilant Marks.

When a marked player joins (marked player is the verified posts), this resource checks the player through
`vigilantmarks_api` and sends a polished NUI alert to every online staff member
with the configured ACE permission.

## Requirements

Install and start `vigilantmarks_api` first.

```cfg
set vigilantmarks_api_key "YOUR_API_KEY"
ensure vigilantmarks_api
ensure vigilantmarks_staff_alerts
```

Grant staff access with ACE permissions:

```cfg
add_ace group.admin vigilantmarks.staff allow
```

Or grant a specific identifier:

```cfg
add_ace identifier.discord:123456789012345678 vigilantmarks.staff allow
```

## Risk Filtering

Server-side filtering is controlled in `config.lua`:

```lua
MinimumRisk = "LOW" -- LOW, MEDIUM, HIGH
```

`LOW` sends every marked player to staff.
`MEDIUM` sends only `MEDIUM` and `HIGH`.
`HIGH` sends only `HIGH`.

Each staff member can also open the NUI panel and toggle which risk levels are
visible on their own screen.

## Staff UI

Default command:

```text
/vmalerts
```

Default key:

```text
F7
```

The NUI panel shows:

- player name and server ID.
- highest risk level.
- total verified marks.
- primary reason.
- normalized identifiers.
- all returned marks and post links.

Passive toast alerts appear automatically when a matching marked player joins.
