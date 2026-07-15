# Digital APMC Platform

A production-oriented SaaS foundation for digitizing Indian APMC mandi workflows across dalals, farmers, buyers, WhatsApp automation, market rates, billing, and payments.

## Apps

- `apps/api`: Node.js, Express, TypeScript, Prisma, MySQL API with clean architecture.
- `apps/web`: React, TypeScript, Tailwind CSS dashboard experience.
- `docs/architecture.md`: product architecture, domain model, and rollout notes.

## Quick Start

```bash
npm install
cp apps/api/.env.example apps/api/.env
npm run prisma:generate --workspace apps/api
npm run dev
```

Set `DATABASE_URL`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET` before running migrations.

## Core Modules

- Dalal SaaS: farmers, arrivals, auctions, sales, expenses, payments.
- Buyer network: hotel, restaurant, retail, and wholesale requirements.
- Market rates: daily product price, demand, and arrival intelligence.
- WhatsApp assistant: webhook-ready message storage and intent handling.
- AI-ready tables: quality assessment and demand prediction data points.


PHASE 1
You are a Senior Software Architect, Product Designer, and Full Stack Engineer with 15+ years of experience building SaaS platforms, marketplaces, ERP systems, and high-scale agricultural technology products.

I want to build a production-ready Digital APMC Platform.

The goal is not just a CRUD application. Build a real-world SaaS platform that digitizes the current Indian APMC mandi ecosystem.

Think deeply about farmers, dalals (commission agents), traders, hotels, restaurants, and wholesale buyers.

====================================
PRODUCT VISION
====================================

Build a complete Digital APMC ecosystem:

                    Digital APMC Platform

 Farmer Portal
       |
       |
       v
 Dalal Management SaaS  <-----> WhatsApp AI Assistant
       |
       |
       v
 Hotel / Retail Buyer Network


The system should help:

1. Dalals manage farmers, arrivals, auctions, sales, payments
2. Farmers track their products, sales, payments, market prices
3. Hotels/restaurants place daily vegetable requirements
4. WhatsApp AI assistant reduce phone calls
5. Future AI modules support crop quality checking and price prediction


====================================
TECH STACK
====================================

Frontend:

- React.js
- TypeScript
- Tailwind CSS
- Shadcn UI
- React Query
- React Hook Form
- Zod validation
- Zustand for state management

Backend:

- Node.js
- Express.js
- TypeScript
- Prisma ORM
- MySQL Database

Authentication:

JWT Authentication
Role Based Access Control

Roles:

SUPER_ADMIN
APMC_ADMIN
DALAL
FARMER
BUYER
STAFF


Architecture:

Use clean architecture:

controllers
services
repositories
validators
middlewares
utils

Follow:

SOLID principles
DRY code
Reusable components
Proper error handling
API versioning


====================================
MAIN MODULE 1:
DALAL MANAGEMENT SAAS
====================================

This is the core system.

Build complete dalal dashboard.

Features:


Farmer Management:

Fields:

Farmer Name
Mobile Number
Village
Address
Bank Details
Total Business
Pending Payments


Show farmer profile:

Example:

Ahmedbhai

Village:
Dhrol

History:

Last 20 Sales

Pending Payment:

₹25,000


====================================

Daily Product Arrival Management


Dalal enters:

Farmer

Product:
Example:
Onion
Tomato
Potato
Chilli


Weight:

Example:

1000 KG


Quality:

Grade A
Grade B
Grade C


Arrival Time:

8:30 AM


Status:

ARRIVED
IN_AUCTION
SOLD


====================================

Auction / Sales Module

Create auction system.


Example:


Farmer:

Ahmedbhai


Product:

Onion


Weight:

1000 KG


Buyer:

XYZ Traders


Selling Rate:

₹18/KG


Total:

₹18,000


Commission:

5%


Expenses:

Labour
Transport
Other Charges


Final Farmer Payment:

₹17,100


System should automatically calculate.


====================================

Billing Module


Generate:

Farmer Receipt

Buyer Invoice

Payment Receipt


PDF generation required.


====================================

Payment Module


Track:

Paid

Pending

Partial Payment


Send reminders.


====================================
MODULE 2:
WHATSAPP AI APMC ASSISTANT
====================================


Integrate WhatsApp Business API.

Farmers should communicate using WhatsApp.


Examples:


Farmer:

"Aaje marcha no bhav?"


Bot Response:


Jamnagar APMC

Green Chilli

Lowest:
₹30/kg

Highest:
₹42/kg

Market Demand:
HIGH

Today's Arrival:
500 Bags


====================================


Farmer asks:

"Maro maal vechayo?"


Bot:


Ahmedbhai

Tomato

Quantity:
50 Crates


Sold Rate:

₹750/crate


Payment Status:

Tomorrow


====================================


WhatsApp Features:


Daily market rate broadcast

Payment reminder

Sale notification

Order notification

Invoice sending


Store all WhatsApp messages.


====================================
MODULE 3:
HOTEL / BUYER NETWORK
====================================


Create buyer marketplace.


Buyer types:


Hotel

Restaurant

Retail Shop

Wholesaler


Buyer can create requirement:


Example:


Need:

Potato:
100 KG

Onion:
50 KG

Tomato:
40 KG


Delivery:

Every Morning 7 AM


Flow:


Buyer Order

↓

Dalal receives demand

↓

APMC Purchase

↓

Delivery

↓

Payment


====================================
MODULE 4:
MARKET RATE SYSTEM
====================================


Maintain daily APMC prices.


Fields:

Product

Minimum Price

Maximum Price

Average Price

Demand Level

Arrival Quantity

Date


Use this data later for AI prediction.


====================================
FUTURE AI MODULES
====================================


Design database and architecture keeping AI ready.


AI Quality Detection:

Farmer uploads product image.


Example:

Onion Image


AI Response:

Quality:
Grade A


Size:
Medium


Expected Market Price:

₹18-20/kg


====================================


AI Demand Prediction:


Example:


Tomorrow Tomato:

Demand:

HIGH


Expected Price Increase:

+10%


====================================
DATABASE DESIGN
====================================


Create professional Prisma schema.


Required tables:


users

roles

permissions


farmers

dalals

buyers


products

categories


daily_arrivals


auctions


sales


payments


commissions


expenses


market_rates


orders


order_items


deliveries


whatsapp_messages


notifications


audit_logs



Use:

created_at

updated_at

deleted_at


where needed.


====================================
ADMIN DASHBOARD
====================================


Create modern SaaS dashboard.


Dashboard Cards:


Today's Arrival

Today's Sales

Pending Payments

Active Farmers

Active Buyers

Revenue

Commission Earned


Charts:

Sales Graph

Product Demand

Market Trends


====================================
UI DESIGN REQUIREMENT
====================================


Create premium modern UI.

Inspiration:

Apple simplicity

Stripe dashboard

Modern SaaS products


Design:

Clean

Mobile responsive

Gujarati farmer friendly

Large buttons

Simple navigation

Fast loading


Support:

English

Gujarati


====================================
SECURITY
====================================


Implement:


JWT auth

Refresh token

Password hashing

Input validation

Rate limiting

CORS security

SQL injection protection

Audit logs


====================================
IMPORTANT
====================================


Do not create demo level code.

Build like a real funded startup product.

Before coding:

1. Analyze requirements
2. Create architecture
3. Create database design
4. Create folder structure
5. Then implement step by step


Write clean production-ready code that a senior engineer would approve.


PHASE 2

You are a Senior Backend Architect and Full Stack SaaS Engineer.

The Digital APMC Platform project skeleton is completed.

Now implement PHASE 2:
Production-ready SaaS foundation.

Do not build random CRUD screens.
Build a strong foundation that supports future Farmer App, Dalal SaaS, WhatsApp Bot, Buyer Marketplace and AI modules.


========================================
1. DATABASE IMPLEMENTATION
========================================

Create complete Prisma schema.

Implement these core models first:

User

fields:

id
name
email
mobile
password
role
status
lastLoginAt
createdAt
updatedAt


Roles:

SUPER_ADMIN
APMC_ADMIN
DALAL
FARMER
BUYER
STAFF


========================================

Dalal Profile

fields:

userId

businessName

licenseNumber

apmcName

city

commissionPercentage


========================================

Farmer Profile

fields:

userId

farmerCode

village

address

bankName

accountNumber

upiId


========================================

Buyer Profile

fields:

userId

businessName

businessType

GSTNumber

address


========================================

Products

fields:

name

category

unit

image

status


Examples:

Onion

Tomato

Potato

Green Chilli


========================================

Daily Arrivals

fields:

farmerId

dalalId

productId

quantity

unit

qualityGrade

arrivalTime

status


Status:

ARRIVED

IN_AUCTION

SOLD


========================================

Sales

fields:

arrivalId

buyerId

sellingRate

totalAmount

commissionAmount

expenseAmount

farmerPayableAmount

paymentStatus


========================================

Payments

fields:

saleId

amount

paymentType

status

paidAt


========================================

Orders

for hotel/buyer network


Order:

buyerId

status

totalAmount


OrderItems:

productId

quantity

expectedRate


========================================

Market Rates

fields:

productId

date

minPrice

maxPrice

averagePrice

arrivalQuantity

demandLevel


========================================

WhatsApp Messages

fields:

userId

mobile

message

direction

status


========================================


Add:

createdAt

updatedAt

deletedAt

where required.


Create:

migration

seed data


========================================
2. AUTHENTICATION SYSTEM
========================================


Implement:


Register API

Login API

Logout API

Refresh Token API

Forgot Password structure


Security:

bcrypt password hashing

JWT access token

JWT refresh token

Middleware authentication


========================================
3. ROLE BASED ACCESS CONTROL
========================================


Create middleware:


SUPER_ADMIN

can access everything


DALAL:

manage own:

farmers

arrivals

sales

payments


FARMER:

view only own:

sales

payments

market rates


BUYER:

manage:

orders


========================================
4. API STRUCTURE
========================================


Create professional structure:


src

/controllers

/services

/repositories

/routes

/middlewares

/validators

/utils

/config


Use:

Service layer

Repository pattern

DTO pattern


========================================
5. GLOBAL FEATURES
========================================


Implement:

Global error handler

Response formatter


Example success:

{
 success:true,
 message:"",
 data:{}
}


Example error:

{
 success:false,
 message:"",
 errors:[]
}


Add:

Request validation

Pagination helper

Search helper

Sorting helper


========================================
6. AUDIT LOG SYSTEM
========================================


Create audit table.


Track:

who changed

what changed

old value

new value

date


Important for financial system.


========================================
7. NOTIFICATION BASE
========================================


Create notification system structure.


Types:

SALE_COMPLETED

PAYMENT_RECEIVED

ORDER_CREATED

MARKET_RATE_UPDATED


Channels:

APP

WHATSAPP

EMAIL


========================================
8. FRONTEND FOUNDATION
========================================


Create:


Authentication pages:

Login

Register


Main Layout:

Sidebar

Header

User Profile


Dashboard Layout


Role based menu.


Create reusable:


Button

Table

Modal

Form

Card

Search

Filter


========================================
9. ADMIN DASHBOARD
========================================


Create first dashboard APIs.


Show:


Total Farmers

Total Dalals

Total Buyers

Today's Arrival

Today's Sales

Pending Payments


========================================
RULES
========================================


Write production quality code.

No temporary solutions.

No fake frontend data.

Use API integration.

Use TypeScript everywhere.

Handle loading states.

Handle errors.

Make mobile responsive.

Think like this will run for 10,000 farmers.

PHASE 3

You are a Senior Product Engineer and SaaS Architect.

Digital APMC Platform Phase 1 (Architecture) and Phase 2 (Foundation, Auth, Database, RBAC) are completed.

Now implement PHASE 3:

"Complete Dalal Business Workflow Engine"

This is the most important module.

Think like you are replacing the traditional APMC diary/register system with a digital SaaS platform.

Focus on real Indian APMC mandi workflow.


=================================================
BUSINESS FLOW
=================================================


Farmer brings product to APMC

↓

Dalal creates arrival entry

↓

Quality and weight verification

↓

Auction / buyer negotiation

↓

Sale completed

↓

Commission + expenses calculation

↓

Farmer settlement

↓

Receipt generated

↓

WhatsApp notification sent



=================================================
MODULE 1:
FARMER MANAGEMENT ADVANCED
=================================================


Enhance farmer module.


Features:


Farmer List:

Search

Filter by village

Total business

Pending payment

Last transaction date


Farmer Profile Dashboard:


Show:

Farmer Details

Total Arrivals

Total Sales

Total Pending Amount

Payment History

Product History


Timeline:

Example:


06 July

Onion

1000 KG

Sold ₹18/KG

Payment Completed


=================================================
MODULE 2:
PRODUCT ARRIVAL MANAGEMENT
=================================================


Create complete arrival workflow.


Dalal Entry Form:


Select Farmer

Select Product


Quantity:

Example:

1000 KG


Unit:

KG

Bag

Crate

Mann


Quality:

Grade A

Grade B

Grade C


Vehicle Number

Driver Details


Notes


Arrival Status:


PENDING

READY_FOR_SALE

SOLD

CANCELLED



Create:

Arrival Number


Example:

ARR-2026-00001



=================================================
MODULE 3:
LIVE AUCTION / SALE SYSTEM
=================================================


Create sale workflow.


From arrival create sale.


Sale Fields:


Buyer

Product

Quantity


Rate:

₹ / KG


Auto calculate:

Gross Amount


Example:


1000 KG x ₹20

=
₹20,000



Commission calculation:


Example:


Commission:

5%


Amount:

₹1000



Expenses:


Labour

Transport

Market Fee

Other Charges



Farmer Settlement:


Gross Amount

-

Commission

-

Expenses


=

Final Payable



Example:


Gross Sale:

₹20,000


Commission:

₹1000


Expenses:

₹500


Farmer Gets:

₹18,500



=================================================
MODULE 4:
BUYER MANAGEMENT
=================================================


Create buyer CRM.


Buyer Types:


Wholesaler

Hotel

Restaurant

Retailer


Fields:


Business Name

Owner Name

Mobile

Address

GST


Show:


Purchase History

Pending Payments

Orders



=================================================
MODULE 5:
PAYMENT SETTLEMENT SYSTEM
=================================================


Build financial module carefully.


Farmer Payments:


Pending

Partial

Completed


Payment Methods:


Cash

UPI

Bank Transfer


Maintain ledger.


Example:


Ahmedbhai Ledger:


Credit:

₹18,500


Paid:

₹10,000


Balance:

₹8,500



Buyer Ledger:


Purchase:

₹20,000


Paid:

₹15000


Due:

₹5000



=================================================
MODULE 6:
INVOICE & RECEIPT SYSTEM
=================================================


Generate PDF.


Farmer Receipt:


APMC Name

Dalal Name

Farmer Name

Product

Weight

Rate

Commission

Expenses

Final Amount


Buyer Invoice:


Products

Quantity

Rate

Total

Payment Status



Add:

PDF download

Print option



=================================================
MODULE 7:
WHATSAPP NOTIFICATION EVENTS
=================================================


Prepare WhatsApp event system.


Do not integrate API yet.

Create event architecture.


Events:


ARRIVAL_CREATED


SALE_COMPLETED


PAYMENT_RECEIVED



Example message:


SALE_COMPLETED:


Hello Ahmedbhai,

Your Onion sale completed.

Quantity:
1000 KG

Rate:
₹20/KG

Final Amount:
₹18,500



=================================================
MODULE 8:
DALAL DASHBOARD
=================================================


Create professional dashboard.


Cards:


Today's Arrival


Today's Sales


Commission Earned


Pending Farmer Payments


Pending Buyer Payments



Charts:


Daily Sales


Top Products


Top Farmers


Top Buyers



=================================================
MODULE 9:
SEARCH AND REPORTS
=================================================


Create reporting engine.


Reports:


Daily Sales Report


Farmer Wise Report


Buyer Wise Report


Product Wise Report


Payment Pending Report


Commission Report



Filters:


Date Range

Product

Farmer

Buyer



Export:

CSV

PDF



=================================================
FRONTEND EXPERIENCE
=================================================


Make UI simple because users are non technical.


Design for Gujarati APMC users.


Rules:


Large buttons

Simple forms

Less typing

Mobile first


Use:

React

Tailwind

Shadcn components



Example Navigation:


Dashboard

Farmers

Arrivals

Sales

Payments

Buyers

Reports

Settings



=================================================
SECURITY RULES
=================================================


Every dalal only sees own data.


Never expose other dalal farmers.


Apply tenant isolation.



=================================================
QUALITY REQUIREMENTS
=================================================


Production grade code only.


No dummy data.


Connect everything with APIs.


Use validation.


Handle errors.


Add loading states.


Use reusable components.


Write scalable architecture.


Think this system will handle:

100 APMC markets

10,000 Dalals

10 lakh Farmers

Millions of transactions.


Before coding:

Review existing structure.

Create implementation plan.

Then implement step by step.

PHASE 4

You are a Senior AI Product Architect, Marketplace Engineer, and Full Stack SaaS Developer.

Digital APMC Platform:

Phase 1:
Architecture completed

Phase 2:
Authentication, Database, RBAC, SaaS foundation completed

Phase 3:
Dalal Management Engine completed
(Farmers, Arrivals, Auctions, Sales, Payments, Reports)

Now implement PHASE 4:

"WhatsApp AI Assistant + Buyer Marketplace + Market Intelligence Platform"

This phase converts the system from a management tool into a complete APMC ecosystem.


================================================
PART 1:
WHATSAPP BUSINESS PLATFORM
================================================


Build WhatsApp communication engine.


Architecture:


Event Generated

↓

Notification Service

↓

Template Resolver

↓

WhatsApp Provider

↓

Delivery Tracking



Support:

Meta WhatsApp Cloud API


Create provider architecture:

providers/

whatsapp/

MetaProvider.ts

MessageService.ts

TemplateService.ts



================================================
DATABASE
================================================


Create tables:


whatsapp_accounts


fields:

id

dalalId

phoneNumberId

businessAccountId

accessToken

status



whatsapp_templates


fields:

name

category

language

body

status



whatsapp_messages


fields:

sender

receiver

message

direction

status

providerMessageId



================================================
WHATSAPP BOT FEATURES
================================================


Farmers can message:


Example:


"bhav"


Bot:


Welcome Ahmedbhai


Today's Jamnagar APMC Rates:


Onion:

Low:
₹15/kg


High:
₹22/kg


Demand:
HIGH



================================================


Question:


"maro maal"


Bot:


Current Active Lots:


Tomato

50 Crates


Status:

Sold


Rate:

₹750/crate


Payment:

Pending



================================================


Question:


"payment"


Bot:


Pending Payment:


₹25,000


Expected:

Tomorrow



================================================
AI MESSAGE UNDERSTANDING
================================================


Integrate AI intent detection.


Examples:


User:

"Aaje marcha ketla?"


Detect:


Intent:

MARKET_PRICE_QUERY


Product:

Chilli



=====================================


User:


"Mara paisa baki ketla?"


Intent:


PAYMENT_QUERY



================================================
PART 2:
HOTEL / BUYER MARKETPLACE
================================================


Create buyer ordering system.


Buyer Types:


Hotel

Restaurant

Retail Store

Wholesaler



================================================

Buyer App Features:

================================================


Daily Requirement:


Example:


Hotel ABC


Needs:


Potato

100 KG


Onion

50 KG


Tomato

40 KG



Delivery:

Morning 7 AM



================================================

ORDER FLOW

================================================


Buyer creates order

↓

System matches available dalals

↓

Dalal accepts

↓

APMC purchase

↓

Delivery

↓

Payment



================================================
ORDER MANAGEMENT
================================================


Order Status:


CREATED

ACCEPTED

PROCESSING

OUT_FOR_DELIVERY

DELIVERED

CANCELLED



Create:


Order Tracking


Invoice


Payment Status



================================================
PART 3:
SMART MATCHING ENGINE
================================================


Create matching algorithm.


Match:


Buyer Demand


with


Dalal Inventory



Based on:


Product

Quantity

Location

Price



Example:


Hotel needs:


100 KG Onion


System finds:


Dalal A:

500 KG available

Price:
₹20


Match Score:

95%



================================================
PART 4:
MARKET RATE INTELLIGENCE
================================================


Create smart market dashboard.


Collect data from:


Sales

Arrivals

Orders



Generate:


Daily Rate


Average Price


Demand Trend


Supply Trend



================================================

Price Prediction Structure:

================================================


Example:


Tomato Tomorrow:


Demand:

HIGH


Expected Price:

+8%



Based on:


Past 30 days price

Arrival quantity

Demand



================================================
PART 5:
AI QUALITY CHECK STRUCTURE
================================================


Prepare AI image system.


Farmer uploads:


Product image


Example:


Onion Photo



AI returns:


Quality:

Grade A


Size:

Medium


Damage:

5%


Expected Market Price:

₹18-22/kg



Create architecture only:

image_upload

analysis_result

confidence_score



================================================
PART 6:
NOTIFICATION SYSTEM
================================================


Create notification engine.


Channels:


WhatsApp

App

Email



Events:


SALE_COMPLETED


PAYMENT_RECEIVED


ORDER_CREATED


PRICE_CHANGED


LOW_SUPPLY_ALERT



================================================
PART 7:
MOBILE FIRST EXPERIENCE
================================================


Optimize UI for:


Farmers

Dalals

Hotels



Important:


Gujarati support

Large buttons

Voice friendly

Simple navigation



================================================
BUYER DASHBOARD
================================================


Show:


Today's Orders

Monthly Purchase

Pending Payments

Favorite Products



================================================
FARMER DASHBOARD
================================================


Show:


My Products

Sales

Payments

Market Rates



================================================
DALAL DASHBOARD UPGRADE
================================================


Add:


Available Stock


Buyer Demand


WhatsApp Conversations


Market Trends



================================================
SECURITY
================================================


Maintain tenant isolation.


One dalal cannot access another dalal data.


Secure WhatsApp tokens.


Encrypt sensitive credentials.



================================================
SCALABILITY REQUIREMENTS
================================================


Design for:


100+ APMC markets

50,000 farmers

10,000 hotels

Millions WhatsApp messages



Use:


Queues

Background Jobs

Caching ready architecture



================================================
IMPORTANT
================================================


Do not create prototype code.

Build like a funded AgriTech startup.

Before coding:

1. Review existing system
2. Update database design
3. Create migration
4. Create services
5. Implement APIs
6. Build frontend

Maintain clean architecture.
## Implemented Phase 4: Dalal-First Voice, WhatsApp, Marketplace, Intelligence

Implemented dalal-adoption features:

- Gujarati voice command parser for arrival entry, payment query, price query, sale query, and farmer search.
- `voice_commands` persistence for raw text, parsed JSON, detected intent, and confirmation status.
- Fast mobile-first entry panel with Browser Speech API abstraction and offline local storage queue.
- Smart farmer suggestion support for duplicate names and village matching.
- Digital diary API and UI for today's farmer/product/quantity/status register.
- Hisab API for total sales, paid amount, and remaining balance.
- WhatsApp provider architecture with Meta Cloud API provider, template resolver, encrypted tokens, and message tracking.
- Buyer marketplace matching records and market intelligence/quality-analysis foundations behind APIs.

Important API paths:

- `POST /api/v1/voice-commands/parse`
- `POST /api/v1/voice-commands/:id/confirm-arrival`
- `GET /api/v1/voice-commands/farmer-suggestions?name=&village=`
- `GET /api/v1/diary/today?search=&date=`
- `GET /api/v1/diary/hisab?farmer=Ahmedbhai`
- `GET /api/v1/whatsapp/messages`
- `POST /api/v1/whatsapp/send-template`
- `POST /api/v1/matches/orders/:orderId/generate`
- `GET /api/v1/market-intelligence`
