# Graph Report - TruthCall  (2026-12-08)

## Corpus Check
- Corpus is ~24,364 words - fits in a single context window. You may not need a graph.

## Summary
- 749 nodes · 1227 edges · 35 communities (29 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 8 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 12
- Community 13
- Community 14
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33

## God Nodes (most connected - your core abstractions)
1. `apiFetch()` - 21 edges
2. `buildApp()` - 16 edges
3. `useTheme()` - 15 edges
4. `DashboardPage()` - 15 edges
5. `compilerOptions` - 14 edges
6. `with` - 13 edges
7. `HomePage()` - 13 edges
8. `TruthCallDb` - 13 edges
9. `normalizePhoneNumber()` - 13 edges
10. `fastify` - 11 edges

## Surprising Connections (you probably didn't know these)
- `handleScan()` --calls--> `analyzeSmsSpam()`  [EXTRACTED]
  apps/mobile/src/app/(tabs)/sms.tsx → packages/shared/src/sms.ts
- `LoginPage()` --calls--> `normalizePhoneNumber()`  [EXTRACTED]
  apps/web/src/app/login/page.tsx → packages/shared/src/phone.ts
- `requestOtp()` --calls--> `normalizePhoneNumber()`  [EXTRACTED]
  apps/web/src/app/login/page.tsx → packages/shared/src/phone.ts
- `HomePage()` --calls--> `analyzeSmsSpam()`  [EXTRACTED]
  apps/web/src/app/page.tsx → packages/shared/src/sms.ts
- `handleAnalyzeSms()` --calls--> `analyzeSmsSpam()`  [EXTRACTED]
  apps/web/src/app/page.tsx → packages/shared/src/sms.ts

## Import Cycles
- None detected.

## Communities (35 total, 6 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (63): AppConfig, loadConfig(), buildApp(), registerAllRoutes(), BuildAppDeps, AuthenticatedPrincipal, createAuthGuard(), fastify (+55 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (54): expo-secure-store@~14.0.0, react-native@0.76.7, BlocklistScreen(), syncNow(), styles, CommunityFeedItem, CommunityScreen(), handleSubmit() (+46 more)

### Community 2 - "Community 2"
Cohesion: 0.07
Nodes (49): firebase@^13.4.0, CATEGORIES, CommunityFeedItem, CommunityPage(), handleBlock(), handleSubmit(), loadFeed(), ApiKeyItem (+41 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (41): build, container_name, depends_on, env_file, environment, ports, profiles, restart (+33 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (40): runs-on, steps, runs-on, steps, strategy, ext, os, target (+32 more)

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (36): dependencies, drizzle-orm@^0.39.0, fastify@^5.2.1, @fastify/cors@^10.0.2, @fastify/jwt@^9.0.4, @fastify/rate-limit@^10.2.2, @truthcall/db@workspace:*, @truthcall/shared@workspace:* (+28 more)

### Community 6 - "Community 6"
Cohesion: 0.07
Nodes (35): dependencies, lucide-react@^0.475.0, next@^15.2.0, react@^19.0.0, react-dom@^19.0.0, @truthcall/api@workspace:*, @truthcall/db@workspace:*, @truthcall/shared@workspace:* (+27 more)

### Community 7 - "Community 7"
Cohesion: 0.08
Nodes (32): CATEGORIES, FAQS, getInitials(), HomePage(), handleBlockNumber(), handleLookup(), handleQuickTry(), handleReport() (+24 more)

### Community 8 - "Community 8"
Cohesion: 0.06
Nodes (35): runs-on, steps, concurrency, cancel-in-progress, group, environment, needs, runs-on (+27 more)

### Community 9 - "Community 9"
Cohesion: 0.07
Nodes (29): needs, runs-on, steps, strategy, jobs, docker, verify, service (+21 more)

### Community 10 - "Community 10"
Cohesion: 0.08
Nodes (27): dependencies, drizzle-orm@^0.39.0, postgres@^3.4.5, devDependencies, drizzle-kit@^0.30.4, tsx@^4.19.2, @types/node@^22.13.4, typescript@^5.7.3 (+19 more)

### Community 11 - "Community 11"
Cohesion: 0.07
Nodes (26): runs-on, steps, CI, EXPO_PUBLIC_API_URL, jobs, build-apk, name, on (+18 more)

### Community 12 - "Community 12"
Cohesion: 0.10
Nodes (22): dependencies, libphonenumber-js@^1.11.18, zod@^3.24.2, devDependencies, typescript@^5.7.3, vitest@^3.0.4, exports, typescript (+14 more)

### Community 13 - "Community 13"
Cohesion: 0.13
Nodes (16): devDependencies, turbo@^2.4.0, typescript@^5.7.3, typescript, name, packageManager, private, scripts (+8 more)

### Community 14 - "Community 14"
Cohesion: 0.12
Nodes (15): package, permissions, com.apple.security.application-groups, expo, android, ios, name, orientation (+7 more)

### Community 15 - "Community 15"
Cohesion: 0.13
Nodes (15): dependencies, @babel/runtime@^8.1.5, expo-linking@~7.0.5, expo-router@~4.0.0, query-string@7.1.3, react-native-safe-area-context@4.12.0, react-native-screens@~4.4.0, @truthcall/shared@workspace:* (+7 more)

### Community 16 - "Community 16"
Cohesion: 0.13
Nodes (14): dependsOn, outputs, cache, persistent, dependsOn, $schema, tasks, build (+6 more)

### Community 17 - "Community 17"
Cohesion: 0.14
Nodes (14): compilerOptions, declaration, declarationMap, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, lib, module (+6 more)

### Community 18 - "Community 18"
Cohesion: 0.20
Nodes (7): config, { getDefaultConfig }, path, workspaceRoot, expo@~52.0.0, nextConfig, expo

### Community 19 - "Community 19"
Cohesion: 0.24
Nodes (9): devDependencies, @types/react@~18.3.12, typescript@^5.7.3, @types/react, typescript, main, name, private (+1 more)

### Community 20 - "Community 20"
Cohesion: 0.20
Nodes (10): compilerOptions, allowJs, declaration, declarationMap, incremental, jsx, lib, noEmit (+2 more)

### Community 21 - "Community 21"
Cohesion: 0.25
Nodes (5): extends, include, exclude, extends, include

### Community 22 - "Community 22"
Cohesion: 0.29
Nodes (6): compilerOptions, outDir, rootDir, exclude, extends, include

### Community 23 - "Community 23"
Cohesion: 0.29
Nodes (5): @expo/config-plugins@~9.0.0, fs, path, { withAndroidManifest, withDangerousMod, withGradleProperties }, @expo/config-plugins

### Community 24 - "Community 24"
Cohesion: 0.29
Nodes (6): compilerOptions, outDir, rootDir, exclude, extends, include

### Community 25 - "Community 25"
Cohesion: 0.33
Nodes (5): compilerOptions, outDir, rootDir, extends, include

### Community 26 - "Community 26"
Cohesion: 0.40
Nodes (5): scripts, android, dev, ios, typecheck

### Community 27 - "Community 27"
Cohesion: 0.40
Nodes (5): compilerOptions, declaration, declarationMap, jsx, noEmit

### Community 28 - "Community 28"
Cohesion: 0.40
Nodes (4): buildCommand, framework, installCommand, $schema

## Knowledge Gaps
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `postgres` connect `Community 10` to `Community 0`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.055728625822083766 - nodes in this community are weakly interconnected._
- **Why does `fastify` connect `Community 0` to `Community 5`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.052313883299798795 - nodes in this community are weakly interconnected._
- **Why does `next` connect `Community 2` to `Community 18`, `Community 6`, `Community 7`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.06696428571428571 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.04994192799070848 - nodes in this community are weakly interconnected._