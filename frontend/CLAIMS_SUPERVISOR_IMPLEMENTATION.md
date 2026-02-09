# Claims Supervisor Role - Complete Implementation

## Overview
The Claims Supervisor role provides comprehensive oversight, workload balancing, and performance monitoring for all Claims Officers within a tenant organization. This role is designed for financial oversight, regulatory compliance, and performance management in high-volume EMS claims environments.

---

## 1. Role Configuration

### User Type
- **Role ID**: `claims-supervisor`
- **Default User**: Alice Moyo (alice.moyo@mars.co.zw)
- **Tenant**: MARS EMS Zimbabwe
- **Badge Color**: Teal (distinguishes from Claims Officer green)

### Permissions
Claims Supervisors have access to:
- ✅ Dashboard
- ✅ Claims (read-only + reassignment)
- ✅ Claims Oversight
- ✅ Claims Analytics
- ✅ Audit Logs

Claims Supervisors do NOT have access to:
- ❌ System Administration
- ❌ Inventory Management
- ❌ Dispatch Operations
- ❌ Tenant Configuration
- ❌ Direct claim editing (unless reassigned to themselves)

---

## 2. Claims Supervisor Dashboard

### File Location
`/src/app/components/modules/claims-supervisor/ClaimsSupervisorDashboard.tsx`

### Key Features

#### Overview Statistics (4 Cards)
1. **Total Claims**
   - Count of all claims across all statuses
   - Shows complete pipeline visibility

2. **SLA Compliant** (Green)
   - Number of claims within SLA
   - Percentage compliance rate
   - Green success indicator

3. **SLA At Risk** (Orange)
   - Claims approaching deadline
   - Needs attention indicator
   - Warning state

4. **SLA Breached** (Red)
   - Overdue claims requiring immediate action
   - Critical alert state
   - Red danger indicator

#### Claims by Status Chart
- Visual bar chart showing distribution across:
  - New
  - In Progress
  - Submitted
  - Pending
  - Paid
  - Disputed
  - Rejected
- Each status shows:
  - Count
  - Progress bar (percentage of total)
  - Total claim value at bottom

#### Claims Aging Buckets
Visual cards showing time-based distribution:
- **0-3 Days** (Green): Fresh claims
- **4-7 Days** (Blue): Normal processing
- **8-14 Days** (Orange): Attention required
- **15+ Days** (Red): Critical aging

Each bucket displays:
- Count
- Percentage of total
- Color-coded background

#### Workload Distribution
Shows all Claims Officers with:
- Officer name and ID
- Breakdown by status:
  - New
  - In Progress
  - Submitted
  - Pending
- Total active claims
- Workload percentage
- Color-coded progress bar:
  - Green: < 30% (available)
  - Orange: 30-39% (normal)
  - Red: ≥ 40% (overloaded)

#### Active Alerts
Real-time notifications for:
- **SLA Breaches** (Critical)
  - Claims exceeding processing deadlines
  - Count of affected claims
  
- **Overloaded Officers** (Warning)
  - Officers with high claim counts
  - Percentage above average
  
- **Aging Claims** (Warning)
  - Claims older than 15 days
  - Requires review

Each alert shows:
- Severity badge (Critical/Warning/Info)
- Title
- Descriptive message
- Timestamp
- Review action button

#### Performance Metrics (3 Cards)
1. **Average Processing Time**
   - Days to complete claims
   - Clock icon

2. **SLA Compliance Rate**
   - Percentage of compliant claims
   - Green checkmark icon

3. **Total Value Under Review**
   - Dollar amount of active claims
   - Purple dollar icon

---

## 3. Claims Master List

### File Location
`/src/app/components/modules/claims-supervisor/ClaimsMasterList.tsx`

### Advanced Filtering System

#### Search Bar
- Search by:
  - Claim ID
  - Patient name
  - Medical aid provider
  - Membership number
- Real-time filtering

#### Filter Dropdowns
1. **Status Filter**
   - All Statuses
   - New
   - In Progress
   - Submitted
   - Pending
   - Paid
   - Disputed

2. **Officer Filter**
   - All Officers
   - Individual officer selection
   - Shows officer ID and name

3. **Aging Filter**
   - All Ages
   - 0-3 Days
   - 4-7 Days
   - 8-14 Days
   - 15+ Days

4. **SLA Status Filter**
   - All SLA
   - Compliant
   - At Risk
   - Breached

#### Sorting Options
- Oldest First (default)
- Newest First
- Highest Value
- Lowest Value
- SLA Priority (breached → at-risk → compliant)

### Claim List Display

#### Column Headers
- Checkbox for bulk selection
- Claim ID
- Patient / Incident
- Medical Aid
- Amount (right-aligned)
- Assigned Officer
- Status
- Aging (center)
- SLA (center)
- Actions (center)

#### Claim Cards
Each claim shows:
- Selection checkbox
- Claim ID (monospace font) + time in system
- Patient name + Incident ID
- Medical aid provider + membership number
- Claim amount (green, bold)
- Assigned officer (with icon)
- Status badge (color-coded)
- Aging indicator (clock icon + days)
- SLA badge (with icon)
- View action button

### Bulk Operations
- Select individual claims
- Select all (checkbox in header)
- Selected count indicator
- **Reassign** button appears when claims selected
- Shows count: "Reassign (5)"

### Export Functionality
- Export button in header
- Generates CSV/Excel of filtered claims
- Includes all visible columns

---

## 4. Claim Detail Dialog (Supervisor View)

### File Location
`/src/app/components/modules/claims-supervisor/ClaimDetailDialog.tsx`

### Layout Structure

#### Header
- Dialog title: "Claim Details - Supervisor View"
- Subtitle: Claim ID + "Read-only oversight"

#### Status Bar
- Current status badge (color-coded)
- SLA status badge
- Time in system (right side)

#### SLA Warning Banner (Conditional)
Shows when claim is At Risk or Breached:
- Orange banner for At Risk
- Red banner for Breached
- Alert icon
- Warning message with due date
- Countdown or overdue time

#### Information Sections

**1. Patient & Incident Card**
- Patient name
- Incident ID
- Claim amount (large, green)

**2. Medical Aid Details Card**
- Provider name
- Membership number (monospace)

**3. Current Assignment Card**
- Assigned officer (name + ID)
- User icon
- Reassign button (blue, outlined)
- Reassignment history (if any):
  - From → To transitions
  - Reason for reassignment
  - Reassigned by + timestamp

**4. Timing Information (3 Cards)**
- Time in System (blue clock)
- Time in Current Status (orange clock)
- SLA Due Date (purple calendar)

**5. Claim Timeline**
Visual timeline with:
- Checkmark icon for completed events
- Clock icon for pending events
- Vertical connector line
- For each event:
  - Action title
  - Description
  - Performed by
  - Timestamp (right side)

Events include:
- Claim created
- Status changes
- Submissions
- Reassignments
- Comments added
- Documents attached

**6. Supervisor Notice Banner**
Blue informational box explaining:
- Read-only access
- How to make changes (reassignment)
- Delegation instructions

#### Footer Actions
- Close button (outlined)
- Reassign Claim button (blue, primary)

---

## 5. Claim Reassignment Workflow

### File Location
`/src/app/components/modules/claims-supervisor/ReassignClaimsDialog.tsx`

### Dialog Structure

#### Header
- Title: "Reassign Claims"
- Description: Count of claims being reassigned
- Handles singular/plural: "1 claim" vs "5 claims"

#### Reassignment Notice Banner
Blue informational alert:
- Alert icon
- "Reassignment Notice" title
- Explains:
  - Immediate transfer
  - Notification to both officers
  - History preservation

#### Selected Claims Display
Gray box showing:
- "Claims to Reassign" header
- Claim ID badges (white, bordered, monospace)
- First 10 claims shown
- "+X more" indicator if > 10 claims

#### Officer Selection
- Label: "Assign to Claims Officer *"
- Dropdown showing:
  - Officer name
  - Officer ID in parentheses
- Required field (asterisk)
- Helper text explaining purpose

#### Reason Input
- Label: "Reason for Reassignment *"
- Large textarea (4 rows)
- Placeholder with examples:
  - Workload balancing
  - Officer expertise
  - Coverage during leave
- Required field
- Helper text: "Logged in audit trail and notifications"

#### Notification Toggle
Gray box with checkbox:
- Label: "Notify both officers immediately"
- Description: "Send email and system notifications"
- Checked by default

#### Reassignment Preview (Conditional)
Green success box (appears when valid):
- "Reassignment Preview" header
- Summary:
  - Count of claims
  - Target officer name
  - Reason text
  - Notification status
- Provides confirmation before submit

#### Audit Notice
Yellow informational banner:
- "Audit Trail" label
- Explains logging:
  - Supervisor ID
  - Timestamp
  - Reason
  - Full history preservation

#### Footer Actions
- Cancel button (outlined)
- Confirm Reassignment button (blue)
  - Disabled until officer and reason provided
  - Shows icon and label

### Reassignment Process
1. Supervisor selects claim(s)
2. Opens reassignment dialog
3. Chooses target officer
4. Enters reason (mandatory)
5. Reviews preview
6. Confirms action
7. System:
   - Updates claim ownership immediately
   - Creates audit log entry
   - Sends notifications (if enabled)
   - Adds to reassignment history
   - Preserves full timeline

---

## 6. Type Definitions

### File Location
`/src/app/types/claimsSupervisor.ts`

### Key Types

#### ClaimStatus
```typescript
'new' | 'in-progress' | 'submitted' | 'pending' | 'paid' | 'disputed' | 'rejected'
```

#### AgingBucket
```typescript
'0-3-days' | '4-7-days' | '8-14-days' | '15-plus-days'
```

#### SLAStatus
```typescript
'compliant' | 'at-risk' | 'breached'
```

#### Claim
Complete claim object including:
- Identification (id, incidentId)
- Patient info (name, membership)
- Financial (amount, provider)
- Status tracking
- Assignment info
- Timestamps
- SLA tracking
- Reassignment history
- Timeline events

#### ClaimReassignment
Record of reassignment action:
- From/To officers
- Reassigned by (supervisor)
- Reason
- Timestamp

#### ClaimTimelineEvent
Individual claim action:
- Action type
- Description
- Performed by
- Timestamp
- Metadata (flexible)

#### ClaimsOfficer
Officer profile with:
- Identification
- Active claims count
- Completed claims count
- Average processing time
- SLA compliance rate
- Workload status

#### ClaimsOversightStats
Dashboard statistics:
- Total claims
- Breakdown by status
- Aging buckets
- SLA metrics
- Processing times
- Total value

#### WorkloadDistribution
Per-officer breakdown:
- Claims by status
- Total workload
- Percentage of capacity

#### ClaimAlert
Notification object:
- Alert type
- Severity
- Message
- Related claim/officer
- Acknowledgement status

#### SupervisorAuditLog
Audit trail record:
- Action type
- Supervisor info
- Related entities
- Timestamp
- Details object

---

## 7. Integration Points

### Claims Module Integration
`/src/app/components/modules/Claims.tsx`

The Claims module detects user role and routes accordingly:

```typescript
if (currentUser.role === 'claims-supervisor') {
  return (
    <Tabs>
      <TabsList>
        <TabsTrigger>Dashboard</TabsTrigger>
        <TabsTrigger>All Claims</TabsTrigger>
      </TabsList>
      <TabsContent>
        <ClaimsSupervisorDashboard />
      </TabsContent>
      <TabsContent>
        <ClaimsMasterList />
      </TabsContent>
    </Tabs>
  );
}

// Otherwise show regular Claims Officer view
```

### Role Context
`/src/app/contexts/RoleContext.tsx`

Permissions matrix includes:
```typescript
'claims-supervisor': [
  'dashboard',
  'claims',
  'claims-oversight',
  'claims-analytics',
  'audit',
]
```

Default user configured:
```typescript
'claims-supervisor': {
  id: 'claims-supervisor-001',
  name: 'Alice Moyo',
  email: 'alice.moyo@mars.co.zw',
  role: 'claims-supervisor',
  tenantId: 'MARS-001',
  tenantName: 'MARS EMS Zimbabwe',
}
```

### Header Integration
`/src/app/components/layout/Header.tsx`

Role appears in:
- Role badge display
- Role switcher dropdown
- Color coding (teal)

### Sidebar Navigation
The Claims Supervisor sees:
- Dashboard
- Claims (routes to supervisor views)
- Audit Logs

---

## 8. UX & Design Highlights

### Color System
- **Green**: Success, compliant, paid
- **Blue**: Active, in-progress, information
- **Orange**: Warning, at-risk, aging
- **Red**: Critical, breached, overdue
- **Teal**: Claims Supervisor role identifier
- **Purple**: Financial metrics

### Typography
- **Monospace**: Claim IDs, membership numbers
- **Bold**: Key metrics, amounts
- **Semibold**: Names, titles
- **Regular**: Descriptions, body text

### Icons
- CheckCircle2: Success, compliance
- AlertTriangle: Warnings, attention needed
- XCircle: Errors, breaches
- Clock: Time tracking, aging
- Users: Officer assignments
- RefreshCw: Reassignment actions
- Eye: View actions
- Calendar: Dates, deadlines

### Spacing
- Cards: Consistent padding and gaps
- Sections: Clear visual separation
- Dense tables: Efficient space usage
- Generous dashboards: Easy scanning

### Interactions
- Hover effects on cards and rows
- Smooth transitions
- Clear button states (disabled, active)
- Bulk selection feedback
- Real-time filter updates

---

## 9. Workflow Examples

### Scenario 1: Identifying Overloaded Officer
1. Supervisor logs in → Dashboard
2. Views Workload Distribution section
3. Sees Patrick Ndlovu at 42% (red indicator)
4. Alert notification: "Patrick Ndlovu has 243 active claims"
5. Navigates to All Claims tab
6. Filters by Officer: Patrick Ndlovu
7. Sorts by: Oldest First
8. Selects 20 oldest claims (checkboxes)
9. Clicks "Reassign (20)" button
10. Selects Tendai Moyo (27% workload)
11. Enters reason: "Workload balancing - Patrick overloaded at 42%"
12. Reviews preview
13. Confirms reassignment
14. Both officers notified
15. Workload automatically rebalanced

### Scenario 2: SLA Breach Response
1. Dashboard shows: 15 SLA Breached claims
2. Alert: "15 claims have exceeded 7-day SLA"
3. Clicks "Review" on alert
4. Navigates to All Claims
5. Filters by: SLA Status = Breached
6. Sorts by: Oldest First
7. Reviews claim CLM-2024-001 (9 days in system)
8. Clicks View
9. Sees detailed timeline
10. Identifies bottleneck: Stuck in "submitted" status for 8 days
11. Reassigns to senior officer for escalation
12. Adds reason: "SLA breach - requires escalation"
13. Confirms action
14. Monitors progress in dashboard

### Scenario 3: New Officer Onboarding
1. New claims officer (Mary) starts
2. Supervisor wants to assign initial workload
3. Goes to All Claims
4. Filters: Status = New
5. Filters: Officer = Unassigned (or Grace - light workload)
6. Selects 10 simple claims
7. Bulk reassigns to Mary
8. Reason: "Initial assignment - onboarding new officer"
9. Mary receives notification with 10 claims
10. Supervisor monitors Mary's progress in Workload Distribution
11. Can adjust assignment if needed

---

## 10. Audit & Compliance

### Audit Log Entries
Every supervisor action creates a log:

```typescript
{
  id: 'AUD-2024-001',
  action: 'claim_reassigned',
  supervisorId: 'claims-supervisor-001',
  supervisorName: 'Alice Moyo',
  claimId: 'CLM-2024-001',
  timestamp: '2026-01-19T14:30:00Z',
  details: {
    fromOfficer: 'Grace Mutasa',
    toOfficer: 'Patrick Ndlovu',
    reason: 'Workload balancing'
  }
}
```

### Logged Actions
- Claim reassignment
- Claim detail views
- Dashboard access
- Filter usage
- Export operations
- Alert acknowledgements

### Compliance Features
- Read-only by default (no accidental edits)
- Mandatory reason for reassignments
- Full history preservation
- Timestamp all actions
- Officer notification trail
- Regulatory reporting ready

---

## 11. Technical Implementation

### Component Structure
```
/src/app/components/modules/claims-supervisor/
  ├── ClaimsSupervisorDashboard.tsx
  ├── ClaimsMasterList.tsx
  ├── ClaimDetailDialog.tsx
  └── ReassignClaimsDialog.tsx

/src/app/types/
  └── claimsSupervisor.ts
```

### State Management
- Local state with useState
- Props drilling for dialog communication
- Role context for permissions
- Mock data for demonstration

### Data Flow
1. Dashboard fetches oversight stats
2. Master list fetches all claims
3. Filters applied client-side
4. Sorting applied client-side
5. Selection tracked in state
6. Dialog opens with selected claims
7. Reassignment updates claims array
8. Audit log created
9. Notifications triggered

---

## 12. Future Enhancements

### Phase 2 Features
- Real-time claim updates (WebSocket)
- Push notifications
- Advanced analytics dashboard
- Custom SLA configuration per claim type
- Automated workload balancing recommendations
- Performance trends over time
- Officer productivity reports
- Integration with medical aid APIs
- Bulk status updates
- Comment/note system
- Document attachment review
- Export to regulatory formats

### Integration Opportunities
- Connect to actual claims database
- Email notification service
- SMS alerts for critical breaches
- Slack/Teams integration
- Mobile app for on-the-go supervision
- BI tool integration (Power BI, Tableau)

---

## 13. Testing Scenarios

### User Acceptance Testing
1. **Dashboard Load Performance**
   - Load with 1000+ claims
   - Verify calculations accurate
   - Check chart rendering

2. **Filter Combinations**
   - Test all filter combinations
   - Verify count accuracy
   - Check empty states

3. **Bulk Reassignment**
   - Select 1 claim
   - Select 10 claims
   - Select 100 claims
   - Verify all reassigned correctly

4. **SLA Calculations**
   - Verify aging buckets accurate
   - Check SLA status logic
   - Test due date calculations

5. **Role Permissions**
   - Verify cannot edit claims directly
   - Confirm audit log access
   - Test no access to admin functions

### Edge Cases
- No claims in system
- All claims assigned to one officer
- Unassigned claims
- Claims without SLA dates
- Very old claims (> 60 days)
- Future-dated claims (error data)

---

## 14. Documentation for End Users

### Quick Start Guide
1. Switch to Claims Supervisor role (header dropdown)
2. Dashboard shows overview of all claims
3. Use filters to find specific claims
4. Select claims for reassignment
5. Monitor workload distribution
6. Respond to alerts promptly

### Best Practices
- Check dashboard daily
- Address SLA breaches immediately
- Balance workload proactively
- Document reassignment reasons clearly
- Monitor aging claims weekly
- Review officer performance monthly

### Keyboard Shortcuts (Future)
- `Ctrl+F`: Focus search
- `Ctrl+A`: Select all visible
- `Ctrl+R`: Open reassign dialog
- `Escape`: Close dialogs
- `Arrow keys`: Navigate claims

---

## 15. Success Metrics

### KPIs to Track
- SLA compliance rate
- Average processing time
- Claims per officer (balance)
- Aging reduction
- Reassignment frequency
- Alert response time

### Target Benchmarks
- SLA compliance: > 95%
- Avg processing: < 5 days
- Workload variance: < 15%
- Claims > 15 days: < 5%
- Reassignments: < 10% of total

---

## Summary

The Claims Supervisor role is now fully implemented with:
- ✅ Complete oversight dashboard
- ✅ Advanced claims filtering and sorting
- ✅ Detailed claim timeline views
- ✅ Bulk reassignment workflow
- ✅ SLA tracking and alerts
- ✅ Workload balancing tools
- ✅ Audit logging
- ✅ Read-only access enforcement
- ✅ Professional finance UI
- ✅ Role switching in header

This implementation provides enterprise-grade financial oversight, regulatory compliance, and performance management capabilities suitable for high-volume EMS claims environments.
