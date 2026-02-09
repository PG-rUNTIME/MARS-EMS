# MARS EMS Management Platform - Backend Specification

**Version:** 1.0  
**Last Updated:** January 19, 2026  
**Document Type:** Comprehensive Backend Specification  
**System:** Multi-Tenant SaaS EMS Operations Management Platform

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [System Architecture](#2-system-architecture)
3. [Technology Stack](#3-technology-stack)
4. [Database Schema](#4-database-schema)
5. [API Specifications](#5-api-specifications)
6. [Authentication & Authorization](#6-authentication--authorization)
7. [Multi-Tenancy Implementation](#7-multi-tenancy-implementation)
8. [Real-Time Features](#8-real-time-features)
9. [Business Logic & Rules](#9-business-logic--rules)
10. [Security & Compliance](#10-security--compliance)
11. [Performance Requirements](#11-performance-requirements)
12. [Deployment Architecture](#12-deployment-architecture)
13. [Integration Points](#13-integration-points)
14. [Monitoring & Observability](#14-monitoring--observability)
15. [Disaster Recovery](#15-disaster-recovery)

---

## 1. Executive Summary

### 1.1 System Overview

MARS EMS Management Platform is a comprehensive, enterprise-grade, multi-tenant SaaS application designed for national ambulance and emergency response organizations. The system provides:

- **Real-time emergency medical services dispatch**
- **Complete inventory management** (organizational and ambulance-level)
- **Claims processing workflow**
- **Document digitization and management**
- **Multi-tenant architecture** with complete data isolation
- **Platform administration** with white-labeling capabilities
- **Tenant relationship management** for mutual-aid workflows
- **Offline-first mobile operations** with real-time synchronization
- **Comprehensive audit logging** for compliance

### 1.2 Key Requirements

- **High Availability:** 99.9% uptime SLA
- **Data Isolation:** Complete tenant data separation
- **Security:** HIPAA-compliant health data handling
- **Performance:** Sub-200ms API response times
- **Scalability:** Support 1000+ concurrent users per tenant
- **Offline Support:** 7-day offline operation capability
- **Real-time:** WebSocket-based live updates
- **Audit:** Immutable audit trail for all operations

### 1.3 User Roles

1. **Platform Admin (Tenant Admin)** - SaaS platform management
2. **System Administrator** - Organization-level admin
3. **Inventory Officer** - Stock and supply management
4. **Claims Officer** - Claims processing
5. **Claims Supervisor** - Claims oversight and analytics
6. **Emergency Dispatcher** - Real-time dispatch operations
7. **Ambulance Driver** - Field operations and event coverage

---

## 2. System Architecture

### 2.1 Architecture Pattern

**Microservices Architecture** with the following services:

```
┌─────────────────────────────────────────────────────────────┐
│                     API Gateway / Load Balancer              │
│                    (NGINX / AWS ALB / Cloudflare)           │
└─────────────────────────────────────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
┌───────▼────────┐  ┌────────▼────────┐  ┌────────▼────────┐
│  Auth Service  │  │  Core API       │  │ WebSocket       │
│  (JWT/OAuth2)  │  │  Service        │  │ Server          │
└────────────────┘  └─────────────────┘  └─────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
┌───────▼────────┐  ┌────────▼────────┐  ┌────────▼────────┐
│  Dispatch      │  │  Inventory      │  │  Claims         │
│  Service       │  │  Service        │  │  Service        │
└────────────────┘  └─────────────────┘  └─────────────────┘
        │                     │                     │
┌───────▼────────┐  ┌────────▼────────┐  ┌────────▼────────┐
│  Document      │  │  Billing        │  │  Audit          │
│  Service       │  │  Service        │  │  Service        │
└────────────────┘  └─────────────────┘  └─────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
┌───────▼────────┐  ┌────────▼────────┐  ┌────────▼────────┐
│  PostgreSQL    │  │  Redis          │  │  S3 / Object    │
│  (Primary DB)  │  │  (Cache/Queue)  │  │  Storage        │
└────────────────┘  └─────────────────┘  └─────────────────┘
```

### 2.2 Service Breakdown

#### 2.2.1 Auth Service
- User authentication (JWT-based)
- Role-based access control (RBAC)
- Multi-factor authentication (MFA)
- Session management
- Password policies and rotation

#### 2.2.2 Core API Service
- Tenant management
- User management
- Organization settings
- Base management
- Ambulance management
- Crew management

#### 2.2.3 Dispatch Service
- Incident creation and management
- Real-time unit tracking
- GPS location services
- Dispatch workflow
- Incident transfers between tenants

#### 2.2.4 Inventory Service
- Organization inventory
- Ambulance inventory
- Stock management
- Dispatch requests
- Low stock alerts
- Inventory reports

#### 2.2.5 Claims Service
- Claims submission
- Claims review workflow
- Approval/rejection
- Claims analytics
- Performance monitoring

#### 2.2.6 Document Service
- Document upload/storage
- OCR processing
- Document categorization
- Version control
- Access control

#### 2.2.7 Billing Service
- Subscription management
- Usage tracking
- Invoice generation
- Payment processing
- Metered billing

#### 2.2.8 Audit Service
- Immutable audit logs
- Compliance reporting
- Activity tracking
- Security event logging

---

## 3. Technology Stack

### 3.1 Backend Technologies

**Primary Stack:**
```yaml
Runtime: Node.js 20.x LTS
Framework: Express.js 4.x / Fastify 4.x
Language: TypeScript 5.x
API Style: RESTful + GraphQL (optional)
Real-time: Socket.io / WebSockets
```

**Alternative Stack (Recommended for Scale):**
```yaml
Runtime: Go 1.21+
Framework: Fiber / Gin
Language: Go
API Style: gRPC + REST Gateway
Real-time: gorilla/websocket
```

### 3.2 Databases

**Primary Database:**
```yaml
Database: PostgreSQL 15+
Purpose: Transactional data, multi-tenant data
Replication: Master-Slave (Read Replicas)
Partitioning: By tenant_id
```

**Cache Layer:**
```yaml
Cache: Redis 7+
Purpose: Session store, API cache, real-time pub/sub
Clustering: Redis Cluster (3+ nodes)
```

**Document Store (Optional):**
```yaml
Database: MongoDB 6+ / Amazon DocumentDB
Purpose: Audit logs, unstructured data
```

**Search Engine:**
```yaml
Engine: Elasticsearch 8+ / OpenSearch
Purpose: Full-text search, analytics
```

### 3.3 Message Queue

```yaml
Queue: RabbitMQ / Amazon SQS / Redis Queue
Purpose: Async jobs, email notifications, report generation
```

### 3.4 Object Storage

```yaml
Storage: AWS S3 / MinIO / Azure Blob
Purpose: Document files, images, backups
Encryption: AES-256 at rest
```

---

## 4. Database Schema

### 4.1 Multi-Tenant Core Schema

#### 4.1.1 Tenants Table

```sql
CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_name VARCHAR(255) NOT NULL,
  subdomain VARCHAR(100) UNIQUE NOT NULL,
  custom_domain VARCHAR(255) UNIQUE,
  
  -- Subscription
  subscription_plan VARCHAR(50) NOT NULL DEFAULT 'free', -- free, basic, professional, enterprise
  subscription_status VARCHAR(50) NOT NULL DEFAULT 'active', -- active, suspended, cancelled
  billing_email VARCHAR(255) NOT NULL,
  
  -- Branding
  logo_url VARCHAR(500),
  primary_color VARCHAR(7) DEFAULT '#DC2626',
  secondary_color VARCHAR(7) DEFAULT '#FFFFFF',
  
  -- Module Access
  enabled_modules JSONB NOT NULL DEFAULT '[]', -- Array of enabled module IDs
  
  -- Settings
  settings JSONB DEFAULT '{}',
  max_users INTEGER DEFAULT 10,
  max_ambulances INTEGER DEFAULT 5,
  
  -- Status
  is_active BOOLEAN NOT NULL DEFAULT true,
  trial_ends_at TIMESTAMP WITH TIME ZONE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  created_by UUID,
  
  -- Indexes
  CONSTRAINT valid_subscription_plan CHECK (subscription_plan IN ('free', 'basic', 'professional', 'enterprise')),
  CONSTRAINT valid_subscription_status CHECK (subscription_status IN ('active', 'trial', 'suspended', 'cancelled'))
);

CREATE INDEX idx_tenants_subdomain ON tenants(subdomain);
CREATE INDEX idx_tenants_custom_domain ON tenants(custom_domain);
CREATE INDEX idx_tenants_status ON tenants(subscription_status, is_active);
```

#### 4.1.2 Users Table

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  
  -- Authentication
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  mfa_enabled BOOLEAN NOT NULL DEFAULT false,
  mfa_secret VARCHAR(255),
  
  -- Profile
  full_name VARCHAR(255) NOT NULL,
  phone_number VARCHAR(50),
  employee_id VARCHAR(100),
  
  -- Role
  role VARCHAR(50) NOT NULL, -- platform-admin, admin, inventory, claims, claims-supervisor, dispatcher, driver
  
  -- Permissions (for fine-grained control)
  permissions JSONB DEFAULT '[]',
  
  -- Status
  is_active BOOLEAN NOT NULL DEFAULT true,
  email_verified BOOLEAN NOT NULL DEFAULT false,
  email_verified_at TIMESTAMP WITH TIME ZONE,
  last_login_at TIMESTAMP WITH TIME ZONE,
  
  -- Password Management
  password_changed_at TIMESTAMP WITH TIME ZONE,
  password_reset_token VARCHAR(255),
  password_reset_expires_at TIMESTAMP WITH TIME ZONE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT users_email_tenant_unique UNIQUE(email, tenant_id),
  CONSTRAINT valid_role CHECK (role IN ('platform-admin', 'admin', 'inventory', 'claims', 'claims-supervisor', 'dispatcher', 'driver'))
);

CREATE INDEX idx_users_tenant ON users(tenant_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_active ON users(is_active);
```

#### 4.1.3 Tenant Relationships Table

```sql
CREATE TABLE tenant_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  target_tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  
  -- Relationship
  relationship_type VARCHAR(50) NOT NULL DEFAULT 'mutual-aid', -- mutual-aid, partnership, contractor
  status VARCHAR(50) NOT NULL DEFAULT 'pending', -- pending, active, suspended, terminated
  
  -- Terms
  allowed_capabilities JSONB DEFAULT '[]', -- ['incident-transfer', 'resource-sharing', 'data-viewing']
  billing_terms JSONB,
  
  -- Approval
  approved_by_requester UUID REFERENCES users(id),
  approved_by_target UUID REFERENCES users(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  
  -- Metadata
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  CONSTRAINT different_tenants CHECK (requester_tenant_id != target_tenant_id),
  CONSTRAINT unique_relationship UNIQUE(requester_tenant_id, target_tenant_id)
);

CREATE INDEX idx_tenant_relationships_requester ON tenant_relationships(requester_tenant_id);
CREATE INDEX idx_tenant_relationships_target ON tenant_relationships(target_tenant_id);
CREATE INDEX idx_tenant_relationships_status ON tenant_relationships(status);
```

### 4.2 Operational Schema

#### 4.2.1 Ambulances Table

```sql
CREATE TABLE ambulances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  
  -- Identification
  unit_number VARCHAR(100) NOT NULL,
  vehicle_registration VARCHAR(100),
  vin VARCHAR(100),
  
  -- Classification
  ambulance_type VARCHAR(50) NOT NULL, -- ALS, BLS, CCT, Supervisor, Support
  vehicle_make VARCHAR(100),
  vehicle_model VARCHAR(100),
  vehicle_year INTEGER,
  
  -- Status
  operational_status VARCHAR(50) NOT NULL DEFAULT 'out-of-service', -- available, on-call, in-service, out-of-service, maintenance
  last_status_change TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Location
  current_base_id UUID REFERENCES bases(id),
  last_known_latitude DECIMAL(10, 8),
  last_known_longitude DECIMAL(11, 8),
  last_location_update TIMESTAMP WITH TIME ZONE,
  
  -- Maintenance
  mileage INTEGER DEFAULT 0,
  last_service_date DATE,
  next_service_due DATE,
  
  -- Metadata
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  CONSTRAINT ambulances_unit_tenant_unique UNIQUE(unit_number, tenant_id)
);

CREATE INDEX idx_ambulances_tenant ON ambulances(tenant_id);
CREATE INDEX idx_ambulances_status ON ambulances(operational_status);
CREATE INDEX idx_ambulances_base ON ambulances(current_base_id);
CREATE INDEX idx_ambulances_location ON ambulances(last_known_latitude, last_known_longitude);
```

#### 4.2.2 Bases Table

```sql
CREATE TABLE bases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  
  -- Information
  base_name VARCHAR(255) NOT NULL,
  base_code VARCHAR(50),
  
  -- Location
  address TEXT NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  postal_code VARCHAR(20),
  country VARCHAR(100) DEFAULT 'USA',
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  
  -- Contact
  phone_number VARCHAR(50),
  email VARCHAR(255),
  
  -- Capacity
  max_ambulances INTEGER DEFAULT 10,
  
  -- Status
  is_active BOOLEAN NOT NULL DEFAULT true,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  CONSTRAINT bases_name_tenant_unique UNIQUE(base_name, tenant_id)
);

CREATE INDEX idx_bases_tenant ON bases(tenant_id);
CREATE INDEX idx_bases_active ON bases(is_active);
```

#### 4.2.3 Incidents Table

```sql
CREATE TABLE incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  
  -- Incident Details
  incident_number VARCHAR(100) NOT NULL,
  incident_type VARCHAR(100) NOT NULL, -- Medical Emergency, Trauma, Cardiac, Respiratory, etc.
  priority VARCHAR(50) NOT NULL, -- critical, high, medium, low
  
  -- Location
  location_address TEXT NOT NULL,
  location_city VARCHAR(100),
  location_latitude DECIMAL(10, 8),
  location_longitude DECIMAL(11, 8),
  
  -- Assignment
  assigned_ambulance_id UUID REFERENCES ambulances(id),
  assigned_crew JSONB DEFAULT '[]', -- Array of user IDs
  dispatcher_id UUID REFERENCES users(id),
  
  -- Status
  status VARCHAR(50) NOT NULL DEFAULT 'pending', -- pending, dispatched, en-route, on-scene, transport, completed, cancelled
  
  -- Timeline
  reported_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  dispatched_at TIMESTAMP WITH TIME ZONE,
  en_route_at TIMESTAMP WITH TIME ZONE,
  on_scene_at TIMESTAMP WITH TIME ZONE,
  transport_started_at TIMESTAMP WITH TIME ZONE,
  arrived_destination_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  
  -- Patient Information (HIPAA-sensitive)
  patient_info JSONB, -- Encrypted JSON
  
  -- Transfer (for mutual-aid)
  is_transferred BOOLEAN DEFAULT false,
  transferred_from_tenant_id UUID REFERENCES tenants(id),
  transfer_reason TEXT,
  transferred_at TIMESTAMP WITH TIME ZONE,
  
  -- Metadata
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  CONSTRAINT incidents_number_tenant_unique UNIQUE(incident_number, tenant_id)
);

CREATE INDEX idx_incidents_tenant ON incidents(tenant_id);
CREATE INDEX idx_incidents_status ON incidents(status);
CREATE INDEX idx_incidents_priority ON incidents(priority);
CREATE INDEX idx_incidents_ambulance ON incidents(assigned_ambulance_id);
CREATE INDEX idx_incidents_dispatcher ON incidents(dispatcher_id);
CREATE INDEX idx_incidents_reported ON incidents(reported_at DESC);
CREATE INDEX idx_incidents_transferred ON incidents(transferred_from_tenant_id) WHERE is_transferred = true;
```

#### 4.2.4 Events Table (Driver Operations)

```sql
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  
  -- Event Details
  event_name VARCHAR(255) NOT NULL,
  event_type VARCHAR(100) NOT NULL, -- standby, special-event, training, community
  event_location TEXT NOT NULL,
  
  -- Scheduling
  start_time TIMESTAMP WITH TIME ZONE NOT NULL,
  end_time TIMESTAMP WITH TIME ZONE NOT NULL,
  
  -- Coverage
  required_ambulances INTEGER DEFAULT 1,
  assigned_ambulances JSONB DEFAULT '[]', -- Array of ambulance IDs
  
  -- Status
  status VARCHAR(50) NOT NULL DEFAULT 'scheduled', -- scheduled, active, completed, cancelled
  
  -- Metadata
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES users(id)
);

CREATE INDEX idx_events_tenant ON events(tenant_id);
CREATE INDEX idx_events_status ON events(status);
CREATE INDEX idx_events_time ON events(start_time, end_time);
```

### 4.3 Inventory Schema

#### 4.3.1 Inventory Items Table

```sql
CREATE TABLE inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  
  -- Item Information
  item_name VARCHAR(255) NOT NULL,
  item_code VARCHAR(100),
  category VARCHAR(100) NOT NULL, -- Medical Supplies, Equipment, Medication, PPE, Consumables
  subcategory VARCHAR(100),
  
  -- Details
  description TEXT,
  manufacturer VARCHAR(255),
  model_number VARCHAR(100),
  
  -- Unit
  unit_of_measure VARCHAR(50) DEFAULT 'units', -- units, boxes, bottles, kits
  
  -- Thresholds
  critical_quantity INTEGER DEFAULT 10,
  low_quantity INTEGER DEFAULT 25,
  optimal_quantity INTEGER DEFAULT 100,
  
  -- Status
  is_active BOOLEAN NOT NULL DEFAULT true,
  requires_prescription BOOLEAN DEFAULT false,
  is_controlled_substance BOOLEAN DEFAULT false,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  CONSTRAINT inventory_items_code_tenant_unique UNIQUE(item_code, tenant_id)
);

CREATE INDEX idx_inventory_items_tenant ON inventory_items(tenant_id);
CREATE INDEX idx_inventory_items_category ON inventory_items(category);
CREATE INDEX idx_inventory_items_active ON inventory_items(is_active);
```

#### 4.3.2 Organization Inventory Table

```sql
CREATE TABLE organization_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
  
  -- Stock
  current_stock INTEGER NOT NULL DEFAULT 0,
  allocated_stock INTEGER NOT NULL DEFAULT 0, -- Reserved for dispatch
  available_stock INTEGER GENERATED ALWAYS AS (current_stock - allocated_stock) STORED,
  
  -- Location
  storage_location VARCHAR(255),
  
  -- Lot Tracking
  lot_number VARCHAR(100),
  expiration_date DATE,
  
  -- Status
  stock_status VARCHAR(50) GENERATED ALWAYS AS (
    CASE 
      WHEN available_stock <= (SELECT critical_quantity FROM inventory_items WHERE id = item_id) THEN 'critical'
      WHEN available_stock <= (SELECT low_quantity FROM inventory_items WHERE id = item_id) THEN 'low'
      ELSE 'adequate'
    END
  ) STORED,
  
  -- Metadata
  last_restocked_at TIMESTAMP WITH TIME ZONE,
  last_restocked_by UUID REFERENCES users(id),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  CONSTRAINT organization_inventory_item_tenant_unique UNIQUE(item_id, tenant_id, lot_number)
);

CREATE INDEX idx_org_inventory_tenant ON organization_inventory(tenant_id);
CREATE INDEX idx_org_inventory_item ON organization_inventory(item_id);
CREATE INDEX idx_org_inventory_status ON organization_inventory(stock_status);
```

#### 4.3.3 Ambulance Inventory Table

```sql
CREATE TABLE ambulance_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ambulance_id UUID NOT NULL REFERENCES ambulances(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
  
  -- Stock
  current_stock INTEGER NOT NULL DEFAULT 0,
  
  -- Lot Tracking
  lot_number VARCHAR(100),
  expiration_date DATE,
  
  -- Status
  last_checked_at TIMESTAMP WITH TIME ZONE,
  last_checked_by UUID REFERENCES users(id),
  
  -- Metadata
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  CONSTRAINT ambulance_inventory_item_ambulance_unique UNIQUE(item_id, ambulance_id, lot_number)
);

CREATE INDEX idx_ambulance_inventory_ambulance ON ambulance_inventory(ambulance_id);
CREATE INDEX idx_ambulance_inventory_item ON ambulance_inventory(item_id);
```

#### 4.3.4 Inventory Dispatch Requests Table

```sql
CREATE TABLE inventory_dispatch_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  
  -- Request Details
  request_number VARCHAR(100) NOT NULL,
  ambulance_id UUID NOT NULL REFERENCES ambulances(id),
  requested_by UUID NOT NULL REFERENCES users(id),
  
  -- Items
  items JSONB NOT NULL, -- Array of {item_id, quantity, lot_number}
  
  -- Status
  status VARCHAR(50) NOT NULL DEFAULT 'pending', -- pending, approved, dispatched, completed, rejected
  
  -- Approval
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  
  -- Fulfillment
  dispatched_by UUID REFERENCES users(id),
  dispatched_at TIMESTAMP WITH TIME ZONE,
  
  -- Metadata
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  CONSTRAINT dispatch_requests_number_tenant_unique UNIQUE(request_number, tenant_id)
);

CREATE INDEX idx_dispatch_requests_tenant ON inventory_dispatch_requests(tenant_id);
CREATE INDEX idx_dispatch_requests_ambulance ON inventory_dispatch_requests(ambulance_id);
CREATE INDEX idx_dispatch_requests_status ON inventory_dispatch_requests(status);
CREATE INDEX idx_dispatch_requests_created ON inventory_dispatch_requests(created_at DESC);
```

### 4.4 Claims Schema

#### 4.4.1 Claims Table

```sql
CREATE TABLE claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  
  -- Claim Details
  claim_number VARCHAR(100) NOT NULL,
  claim_type VARCHAR(100) NOT NULL, -- Emergency Transport, Non-Emergency, Standby, etc.
  
  -- Incident Link
  incident_id UUID REFERENCES incidents(id),
  
  -- Financial
  claimed_amount DECIMAL(10, 2) NOT NULL,
  approved_amount DECIMAL(10, 2),
  currency VARCHAR(3) DEFAULT 'USD',
  
  -- Patient/Payer (Encrypted)
  patient_info JSONB, -- Encrypted
  insurance_info JSONB, -- Encrypted
  
  -- Submission
  submitted_by UUID NOT NULL REFERENCES users(id),
  submitted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  -- Review
  status VARCHAR(50) NOT NULL DEFAULT 'pending', -- pending, under-review, approved, rejected, paid
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  review_notes TEXT,
  
  -- Supervisor Review
  supervisor_reviewed_by UUID REFERENCES users(id),
  supervisor_reviewed_at TIMESTAMP WITH TIME ZONE,
  supervisor_notes TEXT,
  
  -- Supporting Documents
  documents JSONB DEFAULT '[]', -- Array of document IDs
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  CONSTRAINT claims_number_tenant_unique UNIQUE(claim_number, tenant_id)
);

CREATE INDEX idx_claims_tenant ON claims(tenant_id);
CREATE INDEX idx_claims_status ON claims(status);
CREATE INDEX idx_claims_submitted_by ON claims(submitted_by);
CREATE INDEX idx_claims_reviewed_by ON claims(reviewed_by);
CREATE INDEX idx_claims_supervisor ON claims(supervisor_reviewed_by);
CREATE INDEX idx_claims_submitted ON claims(submitted_at DESC);
```

### 4.5 Documents Schema

#### 4.5.1 Documents Table

```sql
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  
  -- Document Information
  document_name VARCHAR(255) NOT NULL,
  document_type VARCHAR(100) NOT NULL, -- Invoice, Report, Policy, Form, Certificate, etc.
  category VARCHAR(100),
  
  -- File Information
  file_name VARCHAR(255) NOT NULL,
  file_size BIGINT NOT NULL, -- bytes
  mime_type VARCHAR(100) NOT NULL,
  file_path VARCHAR(500) NOT NULL, -- S3 path
  
  -- OCR Data
  ocr_text TEXT,
  ocr_processed BOOLEAN DEFAULT false,
  ocr_processed_at TIMESTAMP WITH TIME ZONE,
  
  -- Metadata
  tags JSONB DEFAULT '[]',
  metadata JSONB DEFAULT '{}',
  
  -- Version Control
  version INTEGER DEFAULT 1,
  parent_document_id UUID REFERENCES documents(id),
  
  -- Access Control
  uploaded_by UUID NOT NULL REFERENCES users(id),
  is_public BOOLEAN DEFAULT false,
  allowed_roles JSONB DEFAULT '[]', -- Array of role names
  
  -- Status
  is_archived BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  archived_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_documents_tenant ON documents(tenant_id);
CREATE INDEX idx_documents_type ON documents(document_type);
CREATE INDEX idx_documents_uploaded_by ON documents(uploaded_by);
CREATE INDEX idx_documents_created ON documents(created_at DESC);
CREATE INDEX idx_documents_archived ON documents(is_archived);
CREATE INDEX idx_documents_parent ON documents(parent_document_id);
```

### 4.6 Audit Schema

#### 4.6.1 Audit Logs Table

```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE SET NULL,
  
  -- Actor
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  user_email VARCHAR(255),
  user_role VARCHAR(50),
  
  -- Action
  action VARCHAR(100) NOT NULL, -- CREATE, UPDATE, DELETE, LOGIN, LOGOUT, APPROVE, REJECT, etc.
  resource_type VARCHAR(100) NOT NULL, -- user, incident, claim, inventory, etc.
  resource_id UUID,
  
  -- Details
  description TEXT NOT NULL,
  changes JSONB, -- Before/after state
  
  -- Context
  ip_address INET,
  user_agent TEXT,
  request_id VARCHAR(100),
  
  -- Timestamp (Immutable)
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_tenant ON audit_logs(tenant_id);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);

-- Make table append-only (prevent updates/deletes)
CREATE RULE audit_logs_no_update AS ON UPDATE TO audit_logs DO INSTEAD NOTHING;
CREATE RULE audit_logs_no_delete AS ON DELETE TO audit_logs DO INSTEAD NOTHING;
```

#### 4.6.2 Platform Audit Logs Table

```sql
CREATE TABLE platform_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Platform Admin Action
  admin_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  admin_email VARCHAR(255),
  
  -- Action
  action VARCHAR(100) NOT NULL, -- CREATE_TENANT, SUSPEND_TENANT, MODIFY_SUBSCRIPTION, etc.
  resource_type VARCHAR(100) NOT NULL, -- tenant, relationship, subscription, etc.
  resource_id UUID,
  affected_tenant_id UUID REFERENCES tenants(id) ON DELETE SET NULL,
  
  -- Details
  description TEXT NOT NULL,
  changes JSONB,
  
  -- Context
  ip_address INET,
  user_agent TEXT,
  
  -- Timestamp
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_platform_audit_admin ON platform_audit_logs(admin_user_id);
CREATE INDEX idx_platform_audit_tenant ON platform_audit_logs(affected_tenant_id);
CREATE INDEX idx_platform_audit_created ON platform_audit_logs(created_at DESC);
```

### 4.7 Billing Schema

#### 4.7.1 Subscriptions Table

```sql
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  
  -- Plan
  plan_id VARCHAR(100) NOT NULL, -- free, basic, professional, enterprise
  billing_cycle VARCHAR(50) NOT NULL, -- monthly, annual
  
  -- Pricing
  base_price DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'USD',
  
  -- Add-ons
  addon_users INTEGER DEFAULT 0,
  addon_ambulances INTEGER DEFAULT 0,
  addon_modules JSONB DEFAULT '[]',
  
  -- Status
  status VARCHAR(50) NOT NULL, -- trial, active, past_due, cancelled, expired
  
  -- Dates
  trial_start DATE,
  trial_end DATE,
  current_period_start DATE NOT NULL,
  current_period_end DATE NOT NULL,
  cancelled_at TIMESTAMP WITH TIME ZONE,
  
  -- Payment
  payment_method_id VARCHAR(255),
  last_payment_date DATE,
  next_payment_date DATE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_subscriptions_tenant ON subscriptions(tenant_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);
CREATE INDEX idx_subscriptions_next_payment ON subscriptions(next_payment_date);
```

#### 4.7.2 Invoices Table

```sql
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  subscription_id UUID NOT NULL REFERENCES subscriptions(id),
  
  -- Invoice Details
  invoice_number VARCHAR(100) NOT NULL UNIQUE,
  
  -- Amounts
  subtotal DECIMAL(10, 2) NOT NULL,
  tax DECIMAL(10, 2) DEFAULT 0,
  total DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'USD',
  
  -- Line Items
  line_items JSONB NOT NULL, -- Array of {description, quantity, unit_price, total}
  
  -- Status
  status VARCHAR(50) NOT NULL DEFAULT 'draft', -- draft, sent, paid, overdue, cancelled
  
  -- Dates
  invoice_date DATE NOT NULL,
  due_date DATE NOT NULL,
  paid_at TIMESTAMP WITH TIME ZONE,
  
  -- Payment
  payment_method VARCHAR(100),
  payment_transaction_id VARCHAR(255),
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_invoices_tenant ON invoices(tenant_id);
CREATE INDEX idx_invoices_subscription ON invoices(subscription_id);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_invoices_due_date ON invoices(due_date);
```

#### 4.7.3 Usage Metrics Table

```sql
CREATE TABLE usage_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  
  -- Metric
  metric_type VARCHAR(100) NOT NULL, -- api_calls, storage_gb, active_users, incidents, etc.
  metric_value DECIMAL(15, 2) NOT NULL,
  
  -- Period
  period_start TIMESTAMP WITH TIME ZONE NOT NULL,
  period_end TIMESTAMP WITH TIME ZONE NOT NULL,
  
  -- Metadata
  metadata JSONB DEFAULT '{}',
  recorded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_usage_metrics_tenant ON usage_metrics(tenant_id);
CREATE INDEX idx_usage_metrics_type ON usage_metrics(metric_type);
CREATE INDEX idx_usage_metrics_period ON usage_metrics(period_start, period_end);
```

### 4.8 Database Partitioning Strategy

For high-volume tables, implement **partitioning by tenant_id**:

```sql
-- Example: Partition audit_logs by tenant_id (range partitioning)
CREATE TABLE audit_logs (
  -- schema as above
) PARTITION BY HASH (tenant_id);

-- Create partitions (example for 10 partitions)
CREATE TABLE audit_logs_p0 PARTITION OF audit_logs FOR VALUES WITH (MODULUS 10, REMAINDER 0);
CREATE TABLE audit_logs_p1 PARTITION OF audit_logs FOR VALUES WITH (MODULUS 10, REMAINDER 1);
-- ... continue for all 10 partitions
```

### 4.9 Row-Level Security (RLS)

Enable PostgreSQL Row-Level Security for multi-tenant isolation:

```sql
-- Enable RLS on tenants table
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see their own tenant
CREATE POLICY tenant_isolation ON tenants
  USING (id = current_setting('app.current_tenant_id')::uuid);

-- Apply to all tenant-scoped tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON users
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- Repeat for all tables with tenant_id
```

---

## 5. API Specifications

### 5.1 API Design Principles

- **RESTful** design following HTTP standards
- **Versioning**: `/api/v1/*` endpoints
- **JSON** request/response format
- **JWT-based** authentication
- **Pagination** for list endpoints
- **Filtering, sorting, searching** support
- **HATEOAS** links for related resources

### 5.2 API Structure

```
Base URL: https://api.mars-ems.com/api/v1
Tenant-specific: https://{subdomain}.mars-ems.com/api/v1
```

### 5.3 Authentication Endpoints

#### 5.3.1 POST /auth/login

**Request:**
```json
{
  "email": "admin@mars.com",
  "password": "SecurePassword123!",
  "mfa_code": "123456" // Optional
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expires_in": 3600,
    "token_type": "Bearer",
    "user": {
      "id": "uuid",
      "email": "admin@mars.com",
      "full_name": "Admin User",
      "role": "admin",
      "tenant_id": "uuid",
      "tenant_name": "MARS EMS"
    }
  }
}
```

#### 5.3.2 POST /auth/refresh

**Request:**
```json
{
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expires_in": 3600
  }
}
```

#### 5.3.3 POST /auth/logout

**Request:**
```json
{
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**
```json
{
  "success": true,
  "message": "Logout successful"
}
```

### 5.4 User Management Endpoints

#### 5.4.1 GET /users

**Query Parameters:**
- `page` (default: 1)
- `limit` (default: 20, max: 100)
- `role` (filter by role)
- `is_active` (filter by status)
- `search` (search by name/email)
- `sort_by` (field to sort by)
- `sort_order` (asc/desc)

**Response:**
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": "uuid",
        "email": "user@mars.com",
        "full_name": "John Doe",
        "role": "dispatcher",
        "is_active": true,
        "last_login_at": "2026-01-19T10:30:00Z",
        "created_at": "2025-01-01T00:00:00Z"
      }
    ],
    "pagination": {
      "current_page": 1,
      "per_page": 20,
      "total": 150,
      "total_pages": 8
    }
  }
}
```

#### 5.4.2 POST /users

**Request:**
```json
{
  "email": "newuser@mars.com",
  "full_name": "Jane Smith",
  "role": "inventory",
  "phone_number": "+1-555-0123",
  "employee_id": "EMP-001",
  "password": "TempPassword123!"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "newuser@mars.com",
    "full_name": "Jane Smith",
    "role": "inventory",
    "is_active": true,
    "email_verified": false,
    "created_at": "2026-01-19T12:00:00Z"
  }
}
```

#### 5.4.3 PUT /users/:id

**Request:**
```json
{
  "full_name": "Jane Smith Updated",
  "phone_number": "+1-555-9999",
  "is_active": true
}
```

#### 5.4.4 DELETE /users/:id

**Response:**
```json
{
  "success": true,
  "message": "User deleted successfully"
}
```

### 5.5 Ambulance Management Endpoints

#### 5.5.1 GET /ambulances

**Query Parameters:**
- `page`, `limit`
- `operational_status` (filter)
- `ambulance_type` (filter)
- `base_id` (filter)
- `search` (unit_number)

**Response:**
```json
{
  "success": true,
  "data": {
    "ambulances": [
      {
        "id": "uuid",
        "unit_number": "MARS-01",
        "ambulance_type": "ALS",
        "operational_status": "available",
        "current_base": {
          "id": "uuid",
          "base_name": "Central Station"
        },
        "last_known_location": {
          "latitude": 40.7128,
          "longitude": -74.0060,
          "updated_at": "2026-01-19T12:30:00Z"
        },
        "vehicle_info": {
          "make": "Ford",
          "model": "Transit",
          "year": 2024,
          "vin": "1FTBW3XM0GKA12345"
        }
      }
    ],
    "pagination": { /* ... */ }
  }
}
```

#### 5.5.2 POST /ambulances

**Request:**
```json
{
  "unit_number": "MARS-05",
  "ambulance_type": "BLS",
  "vehicle_make": "Chevrolet",
  "vehicle_model": "Express",
  "vehicle_year": 2024,
  "vin": "1GCWGAFG4K1234567",
  "current_base_id": "uuid",
  "operational_status": "available"
}
```

#### 5.5.3 PATCH /ambulances/:id/status

**Request:**
```json
{
  "operational_status": "in-service",
  "notes": "Covering community event"
}
```

#### 5.5.4 PUT /ambulances/:id/location

**Request:**
```json
{
  "latitude": 40.7589,
  "longitude": -73.9851
}
```

### 5.6 Incident Management Endpoints

#### 5.6.1 GET /incidents

**Query Parameters:**
- `page`, `limit`
- `status` (filter)
- `priority` (filter)
- `assigned_ambulance_id` (filter)
- `date_from`, `date_to` (filter)

**Response:**
```json
{
  "success": true,
  "data": {
    "incidents": [
      {
        "id": "uuid",
        "incident_number": "INC-2026-001",
        "incident_type": "Medical Emergency",
        "priority": "critical",
        "status": "on-scene",
        "location": {
          "address": "123 Main St, New York, NY",
          "latitude": 40.7128,
          "longitude": -74.0060
        },
        "assigned_ambulance": {
          "id": "uuid",
          "unit_number": "MARS-01"
        },
        "dispatcher": {
          "id": "uuid",
          "full_name": "John Dispatcher"
        },
        "timeline": {
          "reported_at": "2026-01-19T12:00:00Z",
          "dispatched_at": "2026-01-19T12:02:00Z",
          "en_route_at": "2026-01-19T12:05:00Z",
          "on_scene_at": "2026-01-19T12:15:00Z"
        }
      }
    ],
    "pagination": { /* ... */ }
  }
}
```

#### 5.6.2 POST /incidents

**Request:**
```json
{
  "incident_type": "Cardiac Emergency",
  "priority": "critical",
  "location_address": "456 Oak Ave, Brooklyn, NY",
  "location_latitude": 40.6782,
  "location_longitude": -73.9442,
  "patient_info": {
    "age": 65,
    "gender": "male",
    "chief_complaint": "Chest pain"
  },
  "notes": "Patient conscious, difficulty breathing"
}
```

#### 5.6.3 PATCH /incidents/:id/assign

**Request:**
```json
{
  "assigned_ambulance_id": "uuid",
  "assigned_crew": ["user_uuid_1", "user_uuid_2"]
}
```

#### 5.6.4 PATCH /incidents/:id/status

**Request:**
```json
{
  "status": "en-route",
  "notes": "Ambulance en route to scene"
}
```

#### 5.6.5 POST /incidents/:id/transfer

**Request:**
```json
{
  "target_tenant_id": "uuid",
  "transfer_reason": "Outside service area, transferring to County EMS",
  "notes": "Patient stable, priority medium"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "transfer_id": "uuid",
    "status": "pending",
    "message": "Transfer request sent to County EMS"
  }
}
```

### 5.7 Inventory Management Endpoints

#### 5.7.1 GET /inventory/items

**Query Parameters:**
- `page`, `limit`
- `category` (filter)
- `stock_status` (critical, low, adequate)
- `search` (item_name, item_code)

**Response:**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "uuid",
        "item_name": "Epinephrine 1mg/mL",
        "item_code": "MED-EPI-001",
        "category": "Medication",
        "subcategory": "Emergency Drugs",
        "stock_info": {
          "current_stock": 45,
          "allocated_stock": 10,
          "available_stock": 35,
          "stock_status": "adequate",
          "critical_quantity": 10,
          "low_quantity": 25
        },
        "unit_of_measure": "vials",
        "requires_prescription": true
      }
    ],
    "pagination": { /* ... */ }
  }
}
```

#### 5.7.2 POST /inventory/items

**Request:**
```json
{
  "item_name": "Oxygen Tank (D Size)",
  "item_code": "EQP-OXY-D",
  "category": "Equipment",
  "subcategory": "Respiratory",
  "unit_of_measure": "tanks",
  "critical_quantity": 5,
  "low_quantity": 10,
  "optimal_quantity": 25
}
```

#### 5.7.3 POST /inventory/organization/restock

**Request:**
```json
{
  "item_id": "uuid",
  "quantity": 50,
  "lot_number": "LOT-2026-001",
  "expiration_date": "2027-12-31",
  "storage_location": "Main Warehouse - Shelf A3"
}
```

#### 5.7.4 GET /inventory/ambulances/:ambulance_id

**Response:**
```json
{
  "success": true,
  "data": {
    "ambulance": {
      "id": "uuid",
      "unit_number": "MARS-01"
    },
    "inventory": [
      {
        "item_id": "uuid",
        "item_name": "Gauze Pads 4x4",
        "current_stock": 50,
        "lot_number": "LOT-2026-100",
        "expiration_date": "2028-06-30",
        "last_checked_at": "2026-01-18T08:00:00Z"
      }
    ],
    "last_updated": "2026-01-18T08:00:00Z"
  }
}
```

#### 5.7.5 POST /inventory/dispatch-requests

**Request:**
```json
{
  "ambulance_id": "uuid",
  "items": [
    {
      "item_id": "uuid",
      "quantity": 10,
      "lot_number": "LOT-2026-001"
    },
    {
      "item_id": "uuid2",
      "quantity": 5
    }
  ],
  "notes": "Restocking for weekend coverage"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "request_number": "DR-2026-001",
    "status": "pending",
    "ambulance": {
      "id": "uuid",
      "unit_number": "MARS-01"
    },
    "items": [ /* ... */ ],
    "created_at": "2026-01-19T14:00:00Z"
  }
}
```

#### 5.7.6 PATCH /inventory/dispatch-requests/:id/approve

**Request:**
```json
{
  "notes": "Approved for dispatch"
}
```

### 5.8 Claims Management Endpoints

#### 5.8.1 GET /claims

**Query Parameters:**
- `page`, `limit`
- `status` (filter)
- `submitted_by` (filter)
- `date_from`, `date_to` (filter)
- `claim_type` (filter)

**Response:**
```json
{
  "success": true,
  "data": {
    "claims": [
      {
        "id": "uuid",
        "claim_number": "CLM-2026-001",
        "claim_type": "Emergency Transport",
        "claimed_amount": 1250.00,
        "approved_amount": 1150.00,
        "status": "approved",
        "incident": {
          "id": "uuid",
          "incident_number": "INC-2026-001"
        },
        "submitted_by": {
          "id": "uuid",
          "full_name": "Jane Claims Officer"
        },
        "submitted_at": "2026-01-15T10:00:00Z",
        "reviewed_by": {
          "id": "uuid",
          "full_name": "John Supervisor"
        },
        "reviewed_at": "2026-01-16T14:30:00Z"
      }
    ],
    "pagination": { /* ... */ }
  }
}
```

#### 5.8.2 POST /claims

**Request:**
```json
{
  "claim_type": "Emergency Transport",
  "incident_id": "uuid",
  "claimed_amount": 1500.00,
  "patient_info": {
    "name": "John Doe",
    "dob": "1960-05-15",
    "ssn_last4": "1234"
  },
  "insurance_info": {
    "provider": "Blue Cross",
    "policy_number": "BC123456789",
    "group_number": "GRP001"
  },
  "documents": ["doc_uuid_1", "doc_uuid_2"],
  "notes": "Emergency cardiac transport"
}
```

#### 5.8.3 PATCH /claims/:id/review

**Request:**
```json
{
  "status": "approved",
  "approved_amount": 1400.00,
  "review_notes": "Approved with standard adjustment"
}
```

#### 5.8.4 GET /claims/analytics

**Query Parameters:**
- `date_from`, `date_to`
- `claim_type` (filter)
- `status` (filter)

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": {
      "total_claims": 150,
      "total_claimed": 187500.00,
      "total_approved": 175000.00,
      "approval_rate": 93.3,
      "average_claim_amount": 1250.00,
      "average_approval_amount": 1166.67
    },
    "by_status": {
      "pending": 15,
      "under_review": 10,
      "approved": 100,
      "rejected": 15,
      "paid": 10
    },
    "by_type": {
      "Emergency Transport": 80,
      "Non-Emergency": 50,
      "Standby": 20
    },
    "trends": [
      {
        "date": "2026-01-01",
        "claims_count": 5,
        "total_amount": 6250.00
      }
    ]
  }
}
```

### 5.9 Document Management Endpoints

#### 5.9.1 POST /documents/upload

**Request:** (multipart/form-data)
```
file: [binary]
document_type: "Invoice"
category: "Financial"
tags: ["2026", "Q1"]
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "document_name": "invoice_2026_001.pdf",
    "file_name": "invoice_2026_001.pdf",
    "file_size": 524288,
    "mime_type": "application/pdf",
    "document_type": "Invoice",
    "upload_url": "https://cdn.mars-ems.com/documents/uuid.pdf",
    "created_at": "2026-01-19T15:00:00Z"
  }
}
```

#### 5.9.2 GET /documents

**Query Parameters:**
- `page`, `limit`
- `document_type` (filter)
- `category` (filter)
- `search` (document_name)
- `uploaded_by` (filter)
- `date_from`, `date_to` (filter)

#### 5.9.3 GET /documents/:id/download

**Response:** File download (binary)

### 5.10 Platform Admin Endpoints

#### 5.10.1 GET /platform/tenants

**Query Parameters:**
- `page`, `limit`
- `subscription_status` (filter)
- `subscription_plan` (filter)
- `search` (organization_name)

**Response:**
```json
{
  "success": true,
  "data": {
    "tenants": [
      {
        "id": "uuid",
        "organization_name": "MARS Emergency Services",
        "subdomain": "mars",
        "subscription_plan": "enterprise",
        "subscription_status": "active",
        "user_count": 45,
        "ambulance_count": 12,
        "trial_ends_at": null,
        "created_at": "2025-01-01T00:00:00Z"
      }
    ],
    "pagination": { /* ... */ }
  }
}
```

#### 5.10.2 POST /platform/tenants

**Request:**
```json
{
  "organization_name": "County EMS",
  "subdomain": "county-ems",
  "billing_email": "billing@county-ems.com",
  "subscription_plan": "professional",
  "admin_user": {
    "email": "admin@county-ems.com",
    "full_name": "Admin User",
    "password": "TempPassword123!"
  },
  "enabled_modules": [
    "dispatch",
    "inventory",
    "claims",
    "documents"
  ]
}
```

#### 5.10.3 PATCH /platform/tenants/:id/suspend

**Request:**
```json
{
  "reason": "Payment overdue",
  "notify_admin": true
}
```

#### 5.10.4 GET /platform/relationships

**Response:**
```json
{
  "success": true,
  "data": {
    "relationships": [
      {
        "id": "uuid",
        "requester_tenant": {
          "id": "uuid",
          "organization_name": "MARS EMS"
        },
        "target_tenant": {
          "id": "uuid",
          "organization_name": "County EMS"
        },
        "relationship_type": "mutual-aid",
        "status": "active",
        "allowed_capabilities": ["incident-transfer", "resource-sharing"],
        "created_at": "2025-06-01T00:00:00Z"
      }
    ],
    "pagination": { /* ... */ }
  }
}
```

### 5.11 Real-Time WebSocket Events

**Connection:**
```
ws://api.mars-ems.com/ws/v1?token={jwt_token}
```

**Events:**

1. **incident.created**
```json
{
  "event": "incident.created",
  "data": {
    "id": "uuid",
    "incident_number": "INC-2026-001",
    "priority": "critical",
    "location": { /* ... */ }
  }
}
```

2. **incident.updated**
```json
{
  "event": "incident.updated",
  "data": {
    "id": "uuid",
    "status": "on-scene",
    "updated_fields": ["status"]
  }
}
```

3. **ambulance.location_updated**
```json
{
  "event": "ambulance.location_updated",
  "data": {
    "ambulance_id": "uuid",
    "latitude": 40.7128,
    "longitude": -74.0060,
    "timestamp": "2026-01-19T15:30:00Z"
  }
}
```

4. **inventory.low_stock_alert**
```json
{
  "event": "inventory.low_stock_alert",
  "data": {
    "item_id": "uuid",
    "item_name": "Epinephrine",
    "current_stock": 8,
    "critical_quantity": 10
  }
}
```

---

## 6. Authentication & Authorization

### 6.1 Authentication Strategy

**JWT (JSON Web Tokens)** with the following claims:

```json
{
  "sub": "user_uuid",
  "email": "user@mars.com",
  "role": "admin",
  "tenant_id": "tenant_uuid",
  "permissions": ["read:incidents", "write:incidents"],
  "iat": 1705665600,
  "exp": 1705669200
}
```

### 6.2 Token Types

1. **Access Token**: Short-lived (1 hour), used for API requests
2. **Refresh Token**: Long-lived (30 days), used to obtain new access tokens

### 6.3 Role-Based Access Control (RBAC)

#### 6.3.1 Role Permissions Matrix

| Module | Platform Admin | Admin | Inventory | Claims | Claims Supervisor | Dispatcher | Driver |
|--------|---------------|-------|-----------|--------|------------------|------------|--------|
| Platform Dashboard | Full | - | - | - | - | - | - |
| Platform Organizations | Full | - | - | - | - | - | - |
| Platform Relationships | Full | - | - | - | - | - | - |
| Platform Billing | Full | - | - | - | - | - | - |
| Platform Audit | Read | - | - | - | - | - | - |
| Dashboard | - | Full | Read | Read | Read | Read | Read |
| Dispatch | - | Full | - | - | - | Full | Read |
| Incidents | - | Full | - | - | - | Full | Read |
| Map View | - | Full | - | - | - | Full | Read |
| Inventory | - | Full | Full | - | - | - | Read |
| Inventory Dispatch | - | Full | Full | - | - | - | - |
| Ambulance Inventory | - | Full | Read | - | - | - | Full |
| Claims | - | Full | - | Full | Full | - | - |
| Documents | - | Full | Read | Full | Full | Read | Read |
| Users | - | Full | - | - | - | - | - |
| Ambulance Management | - | Full | - | - | - | Read | Read |
| Crew Management | - | Full | - | - | - | Read | Read |
| Bases | - | Full | - | - | - | Read | Read |
| Events | - | Full | - | - | - | Read | Full |
| Audit Logs | - | Read | - | - | - | - | - |
| Settings | - | Full | - | - | - | - | - |

### 6.4 Permission Schema

Permissions are granular and follow the pattern: `action:resource`

Examples:
- `read:incidents`
- `write:incidents`
- `delete:users`
- `approve:claims`
- `transfer:incidents`

### 6.5 Multi-Factor Authentication (MFA)

**TOTP (Time-based One-Time Password)** using Google Authenticator protocol:

1. User enables MFA in settings
2. Server generates secret key
3. User scans QR code with authenticator app
4. User enters 6-digit code to verify
5. Backup codes generated for recovery

**Enforcement:**
- Optional for all users
- Mandatory for Platform Admin
- Configurable per tenant

### 6.6 Session Management

**Redis-based session store:**
- Session ID stored in JWT
- Session data cached in Redis
- Automatic expiration
- Revocation support (logout, password change)

### 6.7 Password Policy

**Requirements:**
- Minimum 12 characters
- At least 1 uppercase letter
- At least 1 lowercase letter
- At least 1 number
- At least 1 special character
- Not in common password list
- Password history (last 5 passwords)
- Rotation every 90 days (configurable)

---

## 7. Multi-Tenancy Implementation

### 7.1 Tenant Isolation Strategy

**Approach:** Database-level isolation using `tenant_id` column + Row-Level Security (RLS)

**Benefits:**
- Single database (cost-effective)
- Complete data isolation
- Scalable to thousands of tenants
- Easy backup/restore per tenant

### 7.2 Tenant Context Middleware

Every API request must include tenant context:

**Method 1: Subdomain-based**
```
https://mars.mars-ems.com/api/v1/incidents
```
Middleware extracts "mars" → looks up tenant_id

**Method 2: JWT-based**
```
Authorization: Bearer {jwt_with_tenant_id}
```
Middleware extracts tenant_id from token

**Method 3: Header-based**
```
X-Tenant-ID: uuid
```
Explicit tenant header (for platform admin)

### 7.3 Tenant Provisioning Workflow

1. **Platform Admin creates tenant**
   - POST /platform/tenants
   - System creates tenant record
   - Generates subdomain
   - Creates default admin user

2. **Database initialization**
   - No separate schema needed (shared schema)
   - RLS policies automatically apply

3. **Initial configuration**
   - Set enabled modules
   - Configure branding
   - Set subscription plan

4. **Onboarding email**
   - Send credentials to tenant admin
   - Welcome email with setup instructions

### 7.4 Tenant Relationship Types

1. **Mutual Aid Agreement**
   - Bi-directional incident transfers
   - Resource sharing
   - No billing implications

2. **Partnership**
   - Data viewing permissions
   - Shared resources
   - Custom billing terms

3. **Contractor**
   - Uni-directional transfers
   - Service-based billing
   - Limited data access

### 7.5 Cross-Tenant Operations

**Incident Transfer Workflow:**

1. Dispatcher in Tenant A creates transfer request
2. API validates relationship exists and is active
3. System creates incident in Tenant B (status: transferred)
4. Original incident in Tenant A marked as transferred
5. Notification sent to Tenant B dispatchers
6. Tenant B accepts/rejects transfer
7. Audit logs record cross-tenant operation

**Security:**
- Only allowed capabilities can be executed
- Audit trail for all cross-tenant operations
- Data masking (sensitive fields hidden)
- Rate limiting on transfers

### 7.6 Data Residency

**Approach:** Single database for all tenants (same region)

**Future Enhancement:**
- Geo-specific databases (US, EU, APAC)
- Tenant chooses data region during signup
- Connection routing based on tenant location

---

## 8. Real-Time Features

### 8.1 WebSocket Architecture

**Technology:** Socket.io / native WebSockets

**Connection Flow:**
1. Client connects with JWT token
2. Server validates token
3. Client joins tenant-specific room
4. Client subscribes to specific channels

**Rooms/Channels:**
- `tenant:{tenant_id}` - All tenant events
- `tenant:{tenant_id}:incidents` - Incident events
- `tenant:{tenant_id}:ambulances` - Ambulance location updates
- `user:{user_id}` - User-specific notifications

### 8.2 Real-Time Events

**Incident Events:**
- `incident.created`
- `incident.updated`
- `incident.assigned`
- `incident.status_changed`
- `incident.transfer_requested`

**Ambulance Events:**
- `ambulance.location_updated`
- `ambulance.status_changed`
- `ambulance.assigned`

**Inventory Events:**
- `inventory.low_stock`
- `inventory.critical_stock`
- `inventory.dispatch_request_created`
- `inventory.dispatch_request_approved`

**Claims Events:**
- `claim.submitted`
- `claim.reviewed`
- `claim.approved`
- `claim.rejected`

### 8.3 Pub/Sub Architecture

**Redis Pub/Sub** for horizontal scaling:

```
Service Instance 1  →  Redis Pub/Sub  →  Connected Clients (WebSocket Server 1)
Service Instance 2  →  Redis Pub/Sub  →  Connected Clients (WebSocket Server 2)
Service Instance 3  →  Redis Pub/Sub  →  Connected Clients (WebSocket Server 3)
```

When Service Instance 1 creates an incident:
1. Publishes event to Redis channel: `tenant:{tenant_id}:incidents`
2. All WebSocket servers subscribed to that channel receive event
3. Each WebSocket server broadcasts to connected clients in that room

### 8.4 Offline Sync Strategy

**Approach:** Service Workers + IndexedDB

**Client-side:**
1. Service Worker intercepts API requests
2. If online: Normal request/response + cache in IndexedDB
3. If offline: Return cached data, queue mutations
4. On reconnect: Sync queued mutations to server

**Server-side:**
1. Accept batched sync operations
2. Apply with conflict resolution
3. Return sync status for each operation

**Conflict Resolution:**
- Last-write-wins for simple fields
- Merge strategy for arrays
- Server-wins for critical fields (status, assignments)

### 8.5 GPS Tracking

**Ambulance Location Updates:**

**Mobile App (Driver):**
- Background location service
- Updates every 10 seconds when on-call
- Updates every 30 seconds when available
- No updates when out-of-service

**API Endpoint:**
```
PUT /ambulances/:id/location
{
  "latitude": 40.7128,
  "longitude": -74.0060,
  "accuracy": 10, // meters
  "speed": 45, // mph
  "heading": 180 // degrees
}
```

**WebSocket Broadcast:**
- Broadcast to `tenant:{tenant_id}:ambulances`
- Dispatchers see real-time map updates
- Calculate ETA based on distance + traffic

### 8.6 Push Notifications

**Channels:**
1. **Web Push** (Service Workers)
2. **Mobile Push** (FCM for Android, APNs for iOS)
3. **In-App Notifications**

**Notification Types:**
- Critical: New high-priority incident
- High: Incident assigned to you
- Medium: Inventory dispatch request approved
- Low: Claim status updated

---

## 9. Business Logic & Rules

### 9.1 Incident Management Rules

**Priority Assignment:**
- `critical`: Life-threatening (cardiac arrest, major trauma)
- `high`: Serious but stable (chest pain, stroke symptoms)
- `medium`: Non-life-threatening urgent (fractures, minor bleeding)
- `low`: Non-urgent (wellness checks, scheduled transports)

**Status Workflow:**
```
pending → dispatched → en-route → on-scene → transport → completed
                           ↓
                       cancelled
```

**Validation Rules:**
- Cannot assign ambulance that is out-of-service
- Cannot assign ambulance already on another active incident
- Cannot change to "completed" without all timeline fields filled
- Cannot delete incident (only cancel)

### 9.2 Inventory Management Rules

**Stock Level Calculation:**
- `available_stock = current_stock - allocated_stock`
- `allocated_stock` = Sum of pending dispatch requests

**Stock Status:**
- `critical`: available_stock ≤ critical_quantity
- `low`: available_stock ≤ low_quantity
- `adequate`: available_stock > low_quantity

**Dispatch Request Workflow:**
```
pending → approved → dispatched → completed
            ↓
         rejected
```

**Validation Rules:**
- Cannot dispatch more than available_stock
- Cannot approve request if stock insufficient
- Expiration date must be > 30 days in future for dispatch
- Controlled substances require additional approval

### 9.3 Claims Processing Rules

**Status Workflow:**
```
pending → under-review → approved → paid
                  ↓
              rejected
```

**Validation Rules:**
- Claimed amount must be > 0
- Must have valid incident_id
- Cannot modify after approved/rejected
- Supervisor review required for amounts > $5,000

**Approval Rules:**
- Claims Officer can review claims up to $5,000
- Claims Supervisor required for $5,000+
- Auto-reject if missing required documents
- Auto-flag if claimed_amount > 2x average

### 9.4 Ambulance Status Rules

**Status Transitions:**
```
out-of-service → available → on-call → available
                                ↓
                          in-service → available
```

**Validation Rules:**
- Cannot set to "on-call" without assigned incident
- Cannot set to "available" if currently assigned to active incident
- "in-service" requires event_id
- "maintenance" blocks all assignments

### 9.5 User Management Rules

**Role Assignment:**
- Platform Admin: Only 1 per platform (super admin)
- Admin: Unlimited per tenant
- Other roles: Based on subscription limits

**Deactivation:**
- Cannot deactivate if assigned to active incidents (Dispatcher)
- Cannot deactivate if assigned to ambulance on-call (Driver)
- Cannot deactivate last Admin user

### 9.6 Billing Rules

**Free Plan:**
- Max 5 users
- Max 2 ambulances
- 100 incidents/month
- Basic modules only

**Basic Plan ($199/mo):**
- Max 25 users
- Max 10 ambulances
- Unlimited incidents
- Standard modules

**Professional Plan ($499/mo):**
- Max 100 users
- Max 50 ambulances
- Advanced modules
- Priority support

**Enterprise Plan (Custom):**
- Unlimited users/ambulances
- All modules
- White-labeling
- Dedicated support
- SLA guarantees

**Metered Billing:**
- Additional users: $10/user/month
- Additional ambulances: $25/ambulance/month
- Storage: $0.10/GB/month (over 100GB)
- API calls: $0.01/1000 calls (over 1M/month)

---

## 10. Security & Compliance

### 10.1 HIPAA Compliance

**Requirements:**
1. **Encryption at Rest**: AES-256 for all PII/PHI
2. **Encryption in Transit**: TLS 1.3 for all communications
3. **Access Controls**: Role-based with audit trails
4. **Data Minimization**: Only collect necessary PHI
5. **Audit Logging**: Immutable logs for all PHI access
6. **Breach Notification**: Automated alerts for security events
7. **Business Associate Agreements**: Required for third-party services

**PHI Fields (Encrypted):**
- Patient name, DOB, SSN
- Medical history, diagnoses
- Insurance information
- Treatment details

**Encryption Strategy:**
- Database-level encryption (PostgreSQL pgcrypto)
- Application-level encryption for sensitive JSONB fields
- Key rotation every 90 days
- Separate encryption keys per tenant

### 10.2 Data Encryption

**At Rest:**
```sql
-- Example: Encrypted patient_info column
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Encrypt on insert
INSERT INTO incidents (patient_info)
VALUES (pgp_sym_encrypt('{"name": "John Doe"}', 'encryption_key'));

-- Decrypt on select
SELECT pgp_sym_decrypt(patient_info::bytea, 'encryption_key') FROM incidents;
```

**In Transit:**
- TLS 1.3 for all HTTPS
- Certificate pinning for mobile apps
- No fallback to HTTP

**Encryption Keys:**
- Stored in AWS KMS / HashiCorp Vault
- Rotated automatically
- Never stored in code/config

### 10.3 API Security

**Rate Limiting:**
- Authentication endpoints: 5 requests/minute
- Standard API: 1000 requests/hour per user
- WebSocket: 100 messages/minute
- File upload: 50 MB/hour

**Input Validation:**
- All inputs sanitized
- SQL injection prevention (parameterized queries)
- XSS prevention (output encoding)
- CSRF protection (tokens for state-changing operations)

**Security Headers:**
```
Content-Security-Policy: default-src 'self'
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Strict-Transport-Security: max-age=31536000
```

### 10.4 Audit Logging

**What to Log:**
- All authentication attempts (success/failure)
- All authorization failures
- All PHI access
- All data modifications (create, update, delete)
- All cross-tenant operations
- All administrative actions

**Log Format:**
```json
{
  "timestamp": "2026-01-19T15:30:00Z",
  "request_id": "uuid",
  "tenant_id": "uuid",
  "user_id": "uuid",
  "action": "UPDATE",
  "resource_type": "incident",
  "resource_id": "uuid",
  "changes": {
    "before": {"status": "pending"},
    "after": {"status": "dispatched"}
  },
  "ip_address": "192.168.1.1",
  "user_agent": "Mozilla/5.0..."
}
```

**Log Retention:**
- Audit logs: 7 years (HIPAA requirement)
- Application logs: 90 days
- Access logs: 1 year

### 10.5 Vulnerability Management

**Practices:**
1. **Dependency Scanning**: Automated (Snyk, Dependabot)
2. **Static Code Analysis**: SonarQube, ESLint
3. **Dynamic Testing**: OWASP ZAP
4. **Penetration Testing**: Annual third-party assessment
5. **Security Patches**: Applied within 48 hours for critical vulnerabilities

### 10.6 Backup & Recovery

**Backup Strategy:**
- **Database**: Automated daily backups to S3
- **Point-in-Time Recovery**: 30-day retention
- **Cross-Region Replication**: DR site in different AWS region
- **Backup Testing**: Monthly restore verification

**RTO/RPO:**
- Recovery Time Objective (RTO): 4 hours
- Recovery Point Objective (RPO): 1 hour

---

## 11. Performance Requirements

### 11.1 Response Time SLAs

| Endpoint Type | Target | Maximum |
|---------------|--------|---------|
| Authentication | 100ms | 500ms |
| Read (single record) | 50ms | 200ms |
| Read (list) | 100ms | 500ms |
| Write (create/update) | 150ms | 1000ms |
| Complex queries | 500ms | 2000ms |
| File upload | N/A | 30s |

### 11.2 Throughput Requirements

- **Concurrent Users**: 1000+ per tenant
- **API Requests**: 10,000 req/sec (platform-wide)
- **WebSocket Connections**: 50,000 concurrent
- **Database Connections**: 500 pool size
- **Message Queue**: 100,000 jobs/hour

### 11.3 Database Optimization

**Indexing Strategy:**
- All foreign keys indexed
- Composite indexes for common queries
- Partial indexes for filtered queries
- Full-text search indexes (GIN)

**Query Optimization:**
- EXPLAIN ANALYZE for all queries
- N+1 query prevention
- Eager loading for relationships
- Query result caching (Redis)

**Connection Pooling:**
```javascript
// Example: PostgreSQL connection pool
const pool = new Pool({
  max: 100, // Max connections
  min: 10,  // Min connections
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});
```

### 11.4 Caching Strategy

**Cache Layers:**

1. **CDN Cache** (CloudFlare):
   - Static assets (images, CSS, JS)
   - TTL: 1 year

2. **Application Cache** (Redis):
   - API responses (read-heavy endpoints)
   - Session data
   - Real-time pub/sub
   - TTL: 5-60 minutes

3. **Database Cache** (PostgreSQL shared_buffers):
   - Query results
   - Hot data

**Cache Invalidation:**
- Write-through on data modification
- TTL-based expiration
- Manual invalidation for critical updates

### 11.5 Horizontal Scaling

**Load Balancing:**
```
Internet → CloudFlare → AWS ALB → [API Server 1, API Server 2, API Server 3]
                                 → [WebSocket Server 1, WebSocket Server 2]
```

**Auto-Scaling Rules:**
- Scale up: CPU > 70% for 5 minutes
- Scale down: CPU < 30% for 10 minutes
- Min instances: 2
- Max instances: 20

**Database Scaling:**
- **Read Replicas**: 2-3 replicas for read-heavy queries
- **Connection Pooling**: PgBouncer
- **Partitioning**: By tenant_id for large tables

---

## 12. Deployment Architecture

### 12.1 Infrastructure (AWS)

```
┌─────────────────────────────────────────────────────────┐
│                      Route 53 (DNS)                      │
└─────────────────────┬───────────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────────┐
│               CloudFront (CDN) + WAF                     │
└─────────────────────┬───────────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────────┐
│          Application Load Balancer (ALB)                │
└─────────┬───────────────────────────────┬───────────────┘
          │                               │
┌─────────▼─────────┐         ┌───────────▼──────────────┐
│  ECS/EKS Cluster  │         │   Lambda Functions       │
│  (API Services)   │         │   (Async Jobs)           │
└─────────┬─────────┘         └──────────────────────────┘
          │
┌─────────▼─────────────────────────────────────────────┐
│                 Data Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌─────────────┐ │
│  │ RDS (Postgres│  │ ElastiCache  │  │  S3 Bucket  │ │
│  │  Multi-AZ)   │  │   (Redis)    │  │  (Files)    │ │
│  └──────────────┘  └──────────────┘  └─────────────┘ │
└───────────────────────────────────────────────────────┘
```

### 12.2 Container Architecture

**Docker Compose (Development):**
```yaml
version: '3.8'
services:
  api:
    build: ./api
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://user:pass@db:5432/mars
      - REDIS_URL=redis://redis:6379
    depends_on:
      - db
      - redis
  
  websocket:
    build: ./websocket
    ports:
      - "3001:3001"
    depends_on:
      - redis
  
  db:
    image: postgres:15
    volumes:
      - postgres_data:/var/lib/postgresql/data
    environment:
      - POSTGRES_PASSWORD=password
  
  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
  
  worker:
    build: ./worker
    depends_on:
      - redis
      - db

volumes:
  postgres_data:
  redis_data:
```

**Kubernetes (Production):**
```yaml
# Example: API Deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: mars-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: mars-api
  template:
    metadata:
      labels:
        app: mars-api
    spec:
      containers:
      - name: api
        image: mars-ems/api:latest
        ports:
        - containerPort: 3000
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: db-credentials
              key: url
        resources:
          requests:
            memory: "512Mi"
            cpu: "500m"
          limits:
            memory: "1Gi"
            cpu: "1000m"
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 3000
          initialDelaySeconds: 10
          periodSeconds: 5
```

### 12.3 CI/CD Pipeline

**GitHub Actions Workflow:**
```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Run tests
        run: npm test
      
      - name: Run security scan
        run: npm audit
      
      - name: SonarCloud Scan
        uses: SonarSource/sonarcloud-github-action@master

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - name: Build Docker image
        run: docker build -t mars-api:${{ github.sha }} .
      
      - name: Push to ECR
        run: |
          aws ecr get-login-password | docker login --username AWS --password-stdin ecr
          docker push mars-api:${{ github.sha }}

  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to ECS
        run: |
          aws ecs update-service --cluster mars-cluster \
            --service mars-api --force-new-deployment
```

### 12.4 Environment Configuration

**Environments:**
1. **Development**: Local Docker Compose
2. **Staging**: AWS ECS (single instance)
3. **Production**: AWS EKS (multi-AZ, auto-scaling)

**Environment Variables:**
```bash
# Database
DATABASE_URL=postgresql://user:pass@host:5432/mars
DATABASE_POOL_MIN=10
DATABASE_POOL_MAX=100

# Redis
REDIS_URL=redis://host:6379
REDIS_CLUSTER_ENABLED=true

# S3
AWS_S3_BUCKET=mars-ems-documents
AWS_S3_REGION=us-east-1

# JWT
JWT_SECRET=<secure-random-string>
JWT_ACCESS_EXPIRY=3600
JWT_REFRESH_EXPIRY=2592000

# Encryption
ENCRYPTION_KEY=<secure-key-from-kms>
ENCRYPTION_ROTATION_DAYS=90

# External Services
SENDGRID_API_KEY=<api-key>
STRIPE_SECRET_KEY=<api-key>
GOOGLE_MAPS_API_KEY=<api-key>

# Feature Flags
ENABLE_MFA=true
ENABLE_OFFLINE_SYNC=true
ENABLE_CROSS_TENANT_TRANSFERS=true
```

---

## 13. Integration Points

### 13.1 Third-Party Services

#### 13.1.1 Payment Processing (Stripe)

**Purpose:** Subscription billing, invoice payments

**API Integration:**
```javascript
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// Create customer
const customer = await stripe.customers.create({
  email: tenant.billing_email,
  metadata: { tenant_id: tenant.id }
});

// Create subscription
const subscription = await stripe.subscriptions.create({
  customer: customer.id,
  items: [{ price: 'price_professional_monthly' }],
  metadata: { tenant_id: tenant.id }
});

// Webhook handler for events
app.post('/webhooks/stripe', async (req, res) => {
  const event = req.body;
  
  switch (event.type) {
    case 'invoice.paid':
      await handleInvoicePaid(event.data.object);
      break;
    case 'invoice.payment_failed':
      await handlePaymentFailed(event.data.object);
      break;
  }
});
```

#### 13.1.2 Email Service (SendGrid)

**Purpose:** Transactional emails, notifications

**Templates:**
- Welcome email (new tenant)
- Password reset
- MFA setup
- Incident notifications
- Invoice emails

**Example:**
```javascript
const sgMail = require('@sendgrid/mail');
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

const msg = {
  to: user.email,
  from: 'noreply@mars-ems.com',
  templateId: 'd-incident-notification',
  dynamicTemplateData: {
    user_name: user.full_name,
    incident_number: incident.incident_number,
    priority: incident.priority,
    location: incident.location_address
  }
};

await sgMail.send(msg);
```

#### 13.1.3 SMS Service (Twilio)

**Purpose:** Critical alerts, MFA codes

**Example:**
```javascript
const twilio = require('twilio');
const client = twilio(ACCOUNT_SID, AUTH_TOKEN);

await client.messages.create({
  body: `CRITICAL INCIDENT: ${incident.incident_number} - ${incident.location}`,
  from: '+1234567890',
  to: dispatcher.phone_number
});
```

#### 13.1.4 Maps & Geocoding (Google Maps API)

**Purpose:** Address validation, geocoding, route calculation

**Endpoints Used:**
- Geocoding API: Convert addresses to lat/lng
- Directions API: Calculate ETA
- Maps JavaScript API: Display maps in UI

**Example:**
```javascript
const { Client } = require("@googlemaps/google-maps-services-js");
const client = new Client({});

// Geocode address
const response = await client.geocode({
  params: {
    address: incident.location_address,
    key: process.env.GOOGLE_MAPS_API_KEY
  }
});

const location = response.data.results[0].geometry.location;
incident.latitude = location.lat;
incident.longitude = location.lng;
```

#### 13.1.5 Document OCR (AWS Textract)

**Purpose:** Extract text from uploaded documents

**Example:**
```javascript
const AWS = require('aws-sdk');
const textract = new AWS.Textract();

const params = {
  Document: {
    S3Object: {
      Bucket: 'mars-ems-documents',
      Name: document.file_path
    }
  }
};

const result = await textract.detectDocumentText(params).promise();
const extractedText = result.Blocks
  .filter(block => block.BlockType === 'LINE')
  .map(block => block.Text)
  .join('\n');

document.ocr_text = extractedText;
```

### 13.2 Webhook Integrations

**Outgoing Webhooks:**

Tenants can configure webhooks to receive events:

**Configuration:**
```json
{
  "url": "https://customer.com/webhooks/mars",
  "events": ["incident.created", "incident.completed"],
  "secret": "webhook_secret_for_signature"
}
```

**Payload:**
```json
{
  "event": "incident.created",
  "timestamp": "2026-01-19T15:00:00Z",
  "tenant_id": "uuid",
  "data": {
    "id": "uuid",
    "incident_number": "INC-2026-001",
    "priority": "critical"
  },
  "signature": "sha256=..."
}
```

**Retry Policy:**
- 3 retries with exponential backoff
- 1s, 5s, 25s intervals
- Failed webhooks logged for manual retry

### 13.3 API Rate Limiting

**Strategy:** Token bucket algorithm with Redis

**Implementation:**
```javascript
const rateLimit = require('express-rate-limit');
const RedisStore = require('rate-limit-redis');

const limiter = rateLimit({
  store: new RedisStore({
    client: redisClient,
    prefix: 'rl:'
  }),
  windowMs: 60 * 60 * 1000, // 1 hour
  max: async (req) => {
    // Different limits based on subscription plan
    const tenant = req.tenant;
    switch (tenant.subscription_plan) {
      case 'enterprise': return 10000;
      case 'professional': return 5000;
      case 'basic': return 1000;
      default: return 100;
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);
```

---

## 14. Monitoring & Observability

### 14.1 Application Monitoring

**Tools:**
- **APM**: New Relic / DataDog
- **Error Tracking**: Sentry
- **Log Aggregation**: ELK Stack (Elasticsearch, Logstash, Kibana) / CloudWatch

**Metrics to Track:**
- Request rate (req/sec)
- Response time (p50, p95, p99)
- Error rate (4xx, 5xx)
- Database query performance
- Cache hit ratio
- WebSocket connection count

### 14.2 Infrastructure Monitoring

**CloudWatch Metrics:**
- EC2/ECS CPU, Memory, Network
- RDS connections, IOPS, latency
- ElastiCache hit rate, evictions
- ALB request count, latency

**Alarms:**
- CPU > 80% for 5 minutes
- Database connections > 90% pool
- Error rate > 1% for 5 minutes
- Disk space < 20%

### 14.3 Log Management

**Structured Logging:**
```javascript
const logger = require('pino')();

logger.info({
  request_id: req.id,
  tenant_id: req.tenant.id,
  user_id: req.user.id,
  action: 'incident.created',
  resource_id: incident.id,
  duration_ms: 150
}, 'Incident created successfully');
```

**Log Levels:**
- `error`: Application errors, exceptions
- `warn`: Deprecated API usage, validation warnings
- `info`: Normal operations, state changes
- `debug`: Detailed debugging (disabled in production)

### 14.4 Distributed Tracing

**OpenTelemetry Integration:**

```javascript
const { trace } = require('@opentelemetry/api');
const tracer = trace.getTracer('mars-ems-api');

app.post('/incidents', async (req, res) => {
  const span = tracer.startSpan('create-incident');
  
  try {
    // Business logic
    const incident = await createIncident(req.body);
    span.setStatus({ code: SpanStatusCode.OK });
    res.json(incident);
  } catch (error) {
    span.setStatus({ code: SpanStatusCode.ERROR });
    span.recordException(error);
    throw error;
  } finally {
    span.end();
  }
});
```

### 14.5 Health Checks

**Endpoints:**

1. **Liveness Probe** - `/health`
```json
{
  "status": "ok",
  "timestamp": "2026-01-19T15:00:00Z"
}
```

2. **Readiness Probe** - `/ready`
```json
{
  "status": "ready",
  "checks": {
    "database": "ok",
    "redis": "ok",
    "s3": "ok"
  }
}
```

3. **Metrics** - `/metrics` (Prometheus format)
```
http_requests_total{method="POST",route="/incidents",status="200"} 1234
http_request_duration_seconds_bucket{le="0.1"} 800
```

### 14.6 Alerting

**PagerDuty Integration:**

**Critical Alerts:**
- API error rate > 5%
- Database down
- Redis cluster unhealthy
- Disk space < 10%

**Warning Alerts:**
- API response time p95 > 1s
- Database connections > 80%
- SSL certificate expiring in 7 days

---

## 15. Disaster Recovery

### 15.1 Backup Strategy

**Database Backups:**
- **Automated Daily**: RDS automated backups (35-day retention)
- **Weekly Full Backup**: Exported to S3 (90-day retention)
- **Point-in-Time Recovery**: 5-minute granularity

**Document Storage:**
- **S3 Versioning**: Enabled (30-day retention)
- **Cross-Region Replication**: To DR region
- **Lifecycle Policies**: Archive to Glacier after 90 days

### 15.2 Disaster Recovery Plan

**RPO/RTO Targets:**
- Recovery Point Objective (RPO): 1 hour
- Recovery Time Objective (RTO): 4 hours

**DR Runbook:**
1. Detect outage (monitoring alerts)
2. Assess impact and severity
3. Activate DR plan
4. Failover to standby region
5. Verify services operational
6. Update DNS to point to DR region
7. Monitor and validate
8. Post-incident review

**Multi-Region Architecture:**
```
Primary Region (us-east-1)          DR Region (us-west-2)
┌─────────────────┐                 ┌─────────────────┐
│  RDS Primary    │  ──replicate──> │  RDS Standby    │
│  (Master)       │                 │  (Read Replica) │
└─────────────────┘                 └─────────────────┘
┌─────────────────┐                 ┌─────────────────┐
│  S3 Bucket      │  ──replicate──> │  S3 Bucket      │
│  (Primary)      │                 │  (DR)           │
└─────────────────┘                 └─────────────────┘
```

### 15.3 Data Retention Policies

| Data Type | Retention Period | Archive Strategy |
|-----------|------------------|------------------|
| Audit Logs | 7 years | Glacier after 1 year |
| Incidents | Indefinite | Active database |
| Claims | 7 years | Glacier after 3 years |
| Documents | Indefinite | S3 IA after 1 year |
| User Data | Until account deletion | N/A |
| Backups | 90 days | Delete after 90 days |

---

## 16. Development Guidelines

### 16.1 Code Standards

**Linting:**
- ESLint (JavaScript/TypeScript)
- Prettier (code formatting)
- SonarQube (code quality)

**Testing:**
- Unit tests: 80%+ coverage
- Integration tests: Critical workflows
- E2E tests: Main user journeys
- Load tests: Performance benchmarks

### 16.2 API Versioning

**Strategy:** URL-based versioning

**Examples:**
- `/api/v1/incidents` (current)
- `/api/v2/incidents` (future)

**Deprecation Policy:**
- 6-month notice for breaking changes
- 12-month support for deprecated versions

### 16.3 Database Migrations

**Tool:** Knex.js / Prisma Migrate / Flyway

**Example Migration:**
```javascript
exports.up = function(knex) {
  return knex.schema.createTable('incidents', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable().references('id').inTable('tenants');
    table.string('incident_number', 100).notNullable();
    table.string('priority', 50).notNullable();
    table.timestamps(true, true);
    table.unique(['incident_number', 'tenant_id']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('incidents');
};
```

**Migration Process:**
1. Write migration file
2. Test in development
3. Review in staging
4. Execute in production (during maintenance window)
5. Verify data integrity

---

## 17. Appendix

### 17.1 Glossary

- **ALS**: Advanced Life Support
- **BLS**: Basic Life Support
- **CCT**: Critical Care Transport
- **EMS**: Emergency Medical Services
- **PHI**: Protected Health Information
- **HIPAA**: Health Insurance Portability and Accountability Act
- **RLS**: Row-Level Security
- **JWT**: JSON Web Token
- **RBAC**: Role-Based Access Control
- **RPO**: Recovery Point Objective
- **RTO**: Recovery Time Objective

### 17.2 API Response Codes

| Code | Meaning | Usage |
|------|---------|-------|
| 200 | OK | Successful GET, PUT, PATCH, DELETE |
| 201 | Created | Successful POST |
| 204 | No Content | Successful DELETE with no response body |
| 400 | Bad Request | Invalid input, validation error |
| 401 | Unauthorized | Missing or invalid authentication |
| 403 | Forbidden | Authenticated but not authorized |
| 404 | Not Found | Resource doesn't exist |
| 409 | Conflict | Duplicate resource, concurrent update |
| 422 | Unprocessable Entity | Validation errors |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Server error |
| 503 | Service Unavailable | Maintenance mode |

### 17.3 Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": [
      {
        "field": "email",
        "message": "Email is required"
      },
      {
        "field": "password",
        "message": "Password must be at least 12 characters"
      }
    ]
  },
  "request_id": "req_abc123xyz"
}
```

### 17.4 Contact Information

**Development Team:**
- Backend Lead: backend@mars-ems.com
- DevOps Lead: devops@mars-ems.com
- Security Team: security@mars-ems.com

**Support:**
- Enterprise Support: support@mars-ems.com
- Emergency Hotline: 1-800-MARS-EMS

---

## Document End

**Prepared By:** MARS EMS Development Team  
**Approved By:** CTO / Platform Architect  
**Next Review Date:** July 19, 2026

This specification is a living document and will be updated as the platform evolves.
