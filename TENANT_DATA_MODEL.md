# Workspace and tenant data model

This is the proposed Realtime Database layout. It is documentation only; the current app does not connect to Firebase.

```text
/users/{uid}
/businesses/{businessId}
/businessMembers/{businessId}/{uid}
/workspaces/{businessId}/profile
/workspaces/{businessId}/leads/{leadId}
/workspaces/{businessId}/campaigns/{campaignId}
/workspaces/{businessId}/conversations/{conversationId}
/workspaces/{businessId}/knowledge/{itemId}
/workspaces/{businessId}/consents/{contactId}
/workspaces/{businessId}/suppression/{contactId}
/workspaces/{businessId}/audit/{eventId}
```

## Roles

- `owner`: manages workspace settings and members.
- `manager`: manages leads, campaigns, customer conversations and reports.
- `staff`: accesses only the features explicitly granted to the member.
- `platformAdmin`: platform operations, separately verified on a trusted server; never grant this role from client input.

## Membership record

Example shape (illustrative, not a live record):

```json
{
  "role": "manager",
  "status": "active",
  "permissions": {
    "leadsRead": true,
    "leadsWrite": true,
    "campaignsManage": true
  }
}
```

## Mandatory authorization behaviour

1. A user must be signed in.
2. The user must have an active membership at `businessMembers/{businessId}/{uid}`.
3. The membership must authorize the requested operation.
4. The requested data path must remain under that same `businessId`.
5. Membership creation, role changes, billing, platform administration, and outbound message dispatch must be performed or verified by trusted server code.
6. Validate all client-supplied fields and enforce record ownership on the server.
7. A user must not be able to grant themselves membership, elevate their role, or change another tenant's ID.

## Launch gate

Do not replace the deny-all rules with permissive rules. Implement and emulator-test membership-aware rules and trusted server checks before storing real customer information. Add tests for cross-tenant read/write attempts, inactive members, role escalation, and deleted accounts.
