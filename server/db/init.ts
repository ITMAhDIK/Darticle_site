import type { ContentItem } from '../../src/types/darticle';
import { getDb } from './schema';
import { computeContentFingerprint, normalizeSourceUrl } from '../lib/engine';
import {
  SEED_COMMUNITIES,
  SEED_ORGANIZATIONS,
  SEED_PERSONS,
  SEED_TOPICS,
} from './seedData';
import {
  LAUNCH_WATERMARK_ISO,
  SEED_CONTENT_ITEMS,
  SEED_RANKING_CONFIGS,
  SEED_RELATIONSHIPS,
  SEED_SOURCES,
  SEED_TOPIC_POSITIONS,
} from './seedContent';
import {
  ORG_ENRICHMENTS,
  SEED_CAREER_EVENTS,
  SEED_INVESTMENTS,
} from './seedEnrichments';
import {
  ENTITY_AVATARS,
  INITIAL_RESEARCH_CHECKPOINTS,
  VERIFIED_CAREER_EVENTS_21,
  VERIFIED_INVESTMENTS_21,
  VERIFIED_RELATIONSHIPS_21,
} from './seedResearch21';

const NEWSROOM_AI_CONFIG_V21 = {
  provider: 'Google Gemini',
  model: 'gemini-4-hydrogen',
  promptVersion: 'darticle-fa-v2.1-newsroom',
  outputLanguage: 'fa',
  maxSummarySentences: 4,
  autoPublishConfidenceThreshold: 0.8,
  reviewConfidenceThreshold: 0.55,
  systemPromptTemplate:
    'شما مجری ارشد تحریریه اقتصادی و فناوری دارتیکل هستید. خبر یا متن را با فارسی طبیعی، رسا و حرفه‌ای استودیوهای تحلیلی گزارش کنید؛ نه ترجمه تحت‌اللفظی. ساختار گزارش: ابتدا خبر یا رویداد اصلی، سپس اهمیت راهبردی برای بازار سرمایه و فناوری، و در پایان پیامد کلیدی همراه با حداکثر ۳ نکته تحلیلی مجزا بدون ادعای ساختگی.',
};

function ensureV2Sync(): void {
  const db = getDb();
  const now = '2026-12-10T07:00:00Z';

  db.exec('BEGIN');
  try {
    const upsertOrg = db.prepare(
      `INSERT OR IGNORE INTO organizations (id, name, name_fa, org_type, domain, description_fa, website)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const o of SEED_ORGANIZATIONS) {
      upsertOrg.run(o.id, o.name, o.nameFa, o.orgType, o.domain, o.descriptionFa, o.website ?? null);
    }

    // Sync unified entity rows for all canonical organizations/labs/funds into persons table
    const upsertOrgEntity = db.prepare(
      `INSERT INTO persons (
        id, slug, entity_type, name, name_fa, aliases_json, title, title_fa, short_bio_fa,
        domains_json, roles_json, strategies_json, communities_json, organizations_json,
        official_website, social_accounts_json, verification_status, editorial_ranks_json,
        founded_date, headquarters, founders_json, products_json, funding_history_json,
        acquisitions_json, research_areas_json, major_models_json, org_status,
        source_links_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', '[]', '[]', ?, '{}', 'verified', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        entity_type = excluded.entity_type,
        founded_date = COALESCE(persons.founded_date, excluded.founded_date),
        headquarters = COALESCE(persons.headquarters, excluded.headquarters),
        founders_json = CASE WHEN persons.founders_json = '[]' THEN excluded.founders_json ELSE persons.founders_json END,
        products_json = CASE WHEN persons.products_json = '[]' THEN excluded.products_json ELSE persons.products_json END,
        funding_history_json = CASE WHEN persons.funding_history_json = '[]' THEN excluded.funding_history_json ELSE persons.funding_history_json END,
        acquisitions_json = CASE WHEN persons.acquisitions_json = '[]' THEN excluded.acquisitions_json ELSE persons.acquisitions_json END,
        research_areas_json = CASE WHEN persons.research_areas_json = '[]' THEN excluded.research_areas_json ELSE persons.research_areas_json END,
        major_models_json = CASE WHEN persons.major_models_json = '[]' THEN excluded.major_models_json ELSE persons.major_models_json END,
        org_status = COALESCE(persons.org_status, excluded.org_status),
        editorial_ranks_json = CASE WHEN persons.editorial_ranks_json = '{}' THEN excluded.editorial_ranks_json ELSE persons.editorial_ranks_json END`
    );

    for (const o of SEED_ORGANIZATIONS) {
      const enrich = ORG_ENRICHMENTS[o.id];
      const entityType = enrich?.entityType ?? 'organization';
      const titleEn = o.orgType;
      const titleFa =
        entityType === 'research_lab'
          ? 'آزمایشگاه پژوهشی هوش مصنوعی'
          : entityType === 'investment_firm'
            ? 'شرکت سرمایه‌گذاری خطرپذیر و مدیریت دارایی'
            : entityType === 'fund'
              ? 'صندوق سرمایه‌گذاری'
              : entityType === 'company'
                ? 'شرکت فناوری / عمومی'
                : 'نهاد و اکوسیستم تخصصی';

      upsertOrgEntity.run(
        o.id,
        o.id,
        entityType,
        o.name,
        o.nameFa,
        JSON.stringify([o.name, o.nameFa]),
        titleEn,
        titleFa,
        o.descriptionFa,
        JSON.stringify([o.domain]),
        JSON.stringify([o.orgType]),
        o.website ?? null,
        JSON.stringify(enrich?.editorialRanks ?? { [o.domain]: 10 }),
        enrich?.foundedDate ?? null,
        enrich?.headquarters ?? null,
        JSON.stringify(enrich?.founders ?? []),
        JSON.stringify(enrich?.products ?? []),
        JSON.stringify(enrich?.fundingHistory ?? []),
        JSON.stringify(enrich?.acquisitions ?? []),
        JSON.stringify(enrich?.researchAreas ?? []),
        JSON.stringify(enrich?.majorModels ?? []),
        enrich?.orgStatus ?? 'فعال',
        o.website ? JSON.stringify([{ url: o.website, sourceType: 'website', label: o.name }]) : '[]',
        now
      );
    }

    const upsertComm = db.prepare(
      `INSERT INTO communities (id, name, name_fa, description_fa, domain, member_person_ids_json)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         name_fa = excluded.name_fa,
         description_fa = excluded.description_fa,
         domain = excluded.domain,
         member_person_ids_json = excluded.member_person_ids_json`
    );
    for (const c of SEED_COMMUNITIES) {
      upsertComm.run(c.id, c.name, c.nameFa, c.descriptionFa, c.domain, JSON.stringify(c.memberPersonIds));
    }

    const upsertRel = db.prepare(
      `INSERT INTO relationships (
        id, source_id, target_id, source_type, target_type, relationship_type,
        relationship_label_fa, status, evidence_source, evidence_url,
        start_date, end_date, confidence, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        source_id = excluded.source_id,
        target_id = excluded.target_id,
        source_type = excluded.source_type,
        target_type = excluded.target_type,
        relationship_type = excluded.relationship_type,
        relationship_label_fa = excluded.relationship_label_fa,
        status = excluded.status,
        evidence_source = excluded.evidence_source,
        evidence_url = excluded.evidence_url,
        start_date = excluded.start_date,
        end_date = excluded.end_date,
        confidence = excluded.confidence,
        notes = excluded.notes`
    );
    for (const r of [...SEED_RELATIONSHIPS, ...VERIFIED_RELATIONSHIPS_21]) {
      upsertRel.run(
        r.id,
        r.sourceId,
        r.targetId,
        r.sourceType,
        r.targetType,
        r.relationshipType,
        r.relationshipLabelFa,
        r.status,
        r.evidenceSource,
        r.evidenceUrl,
        r.startDate,
        r.endDate,
        r.confidence,
        r.notes,
        now
      );
    }

    // Sync career events
    const upsertCareer = db.prepare(
      `INSERT OR IGNORE INTO career_events (
        id, entity_id, organization_id, organization_name, organization_name_fa,
        role_title, role_title_fa, relationship_role, start_date, end_date,
        is_current, company_outcome, outcome_note_fa, summary_fa, source_url, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const ce of [...SEED_CAREER_EVENTS, ...VERIFIED_CAREER_EVENTS_21]) {
      upsertCareer.run(
        ce.id,
        ce.entityId,
        ce.organizationId,
        ce.organizationName,
        ce.organizationNameFa,
        ce.roleTitle,
        ce.roleTitleFa,
        ce.relationshipRole,
        ce.startDate,
        ce.endDate,
        ce.isCurrent ? 1 : 0,
        ce.companyOutcome,
        ce.outcomeNoteFa,
        ce.summaryFa,
        ce.sourceUrl,
        ce.sortOrder
      );
    }

    // Sync investments (with verification_status)
    const upsertInv = db.prepare(
      `INSERT INTO investments (
        id, investor_entity_id, target_entity_id, target_name, target_name_fa,
        investment_date, investment_type, vehicle_name, round_or_stage,
        amount_display, status, source_name, source_url, notes_fa, verification_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        target_entity_id = excluded.target_entity_id,
        target_name = excluded.target_name,
        target_name_fa = excluded.target_name_fa,
        investment_date = excluded.investment_date,
        investment_type = excluded.investment_type,
        vehicle_name = excluded.vehicle_name,
        round_or_stage = excluded.round_or_stage,
        amount_display = excluded.amount_display,
        status = excluded.status,
        source_name = excluded.source_name,
        source_url = excluded.source_url,
        notes_fa = excluded.notes_fa,
        verification_status = excluded.verification_status`
    );
    for (const inv of [...SEED_INVESTMENTS, ...VERIFIED_INVESTMENTS_21]) {
      upsertInv.run(
        inv.id,
        inv.investorEntityId,
        inv.targetEntityId,
        inv.targetName,
        inv.targetNameFa,
        inv.investmentDate,
        inv.investmentType,
        inv.vehicleName,
        inv.roundOrStage,
        inv.amountDisplay,
        inv.status,
        inv.sourceName,
        inv.sourceUrl,
        inv.notesFa,
        inv.verificationStatus ?? 'verified'
      );
    }

    // Sync verified entity profile avatars & provenance without overwriting custom admin uploads
    const updateAvatar = db.prepare(
      `UPDATE persons
       SET image_url = ?, image_provenance_json = ?
       WHERE id = ? AND (image_url IS NULL OR image_url = '' OR image_url LIKE '/assets/avatars/%')`
    );
    for (const [entityId, entry] of Object.entries(ENTITY_AVATARS)) {
      updateAvatar.run(entry.imageUrl, JSON.stringify(entry.provenance), entityId);
    }

    // Sync initial research checkpoints idempotently
    const upsertChk = db.prepare(
      `INSERT OR IGNORE INTO research_checkpoints (
        id, entity_id, category, last_researched_at, source_cursor, status, records_added, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const chk of INITIAL_RESEARCH_CHECKPOINTS) {
      upsertChk.run(
        chk.id,
        chk.entityId,
        chk.category,
        chk.lastResearchedAt,
        chk.sourceCursor,
        chk.status,
        chk.recordsAdded,
        chk.notes
      );
    }

    // Upgrade legacy darticle-fa-v2.0 ai_config automatically to Darticle 2.1 Persian newsroom standard
    const aiRow = db.prepare("SELECT value_json FROM system_settings WHERE key = 'ai_config'").get() as
      | { value_json: string }
      | undefined;
    if (!aiRow) {
      db.prepare('INSERT INTO system_settings (key, value_json) VALUES (?, ?)').run(
        'ai_config',
        JSON.stringify(NEWSROOM_AI_CONFIG_V21)
      );
    } else {
      try {
        const parsed = JSON.parse(aiRow.value_json) as { promptVersion?: string };
        if (!parsed.promptVersion || parsed.promptVersion === 'darticle-fa-v2.0') {
          db.prepare('UPDATE system_settings SET value_json = ? WHERE key = ?').run(
            JSON.stringify({ ...NEWSROOM_AI_CONFIG_V21, ...parsed, ...NEWSROOM_AI_CONFIG_V21 }),
            'ai_config'
          );
        }
      } catch {
        // leave corrupted manual override untouched
      }
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function ensureSeeded(): void {
  const db = getDb();
  const countRow = db.prepare("SELECT COUNT(*) as c FROM persons WHERE entity_type = 'person'").get() as { c: number };
  if (countRow.c > 0) {
    ensureV2Sync();
    return;
  }

  const now = '2026-12-10T07:00:00Z';

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT OR IGNORE INTO users (id, email, display_name, password_hash, role, language_pref, onboarding_completed, briefing_frequency, plan_tier, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run('usr-editorial', 'editorial@darticle.local', 'تحریریه دارتیکل', '!SYSTEM_EDITORIAL!', 'system', 'fa', 1, 'daily', 'enterprise', now);

    const insOrg = db.prepare(
      `INSERT OR IGNORE INTO organizations (id, name, name_fa, org_type, domain, description_fa, website)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const o of SEED_ORGANIZATIONS) {
      insOrg.run(o.id, o.name, o.nameFa, o.orgType, o.domain, o.descriptionFa, o.website ?? null);
    }

    const insComm = db.prepare(
      `INSERT OR IGNORE INTO communities (id, name, name_fa, description_fa, domain, member_person_ids_json)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const c of SEED_COMMUNITIES) {
      insComm.run(c.id, c.name, c.nameFa, c.descriptionFa, c.domain, JSON.stringify(c.memberPersonIds));
    }

    const insTopic = db.prepare(
      `INSERT OR IGNORE INTO topics (id, slug, name_en, name_fa, parent_id, domain, description_fa, related_topic_ids_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const t of SEED_TOPICS) {
      insTopic.run(t.id, t.slug, t.nameEn, t.nameFa, t.parentId, t.domain, t.descriptionFa, JSON.stringify(t.relatedTopicIds));
    }

    const insPerson = db.prepare(
      `INSERT INTO persons (
        id, slug, entity_type, name, name_fa, aliases_json, title, title_fa, short_bio_fa,
        domains_json, roles_json, strategies_json, communities_json, organizations_json,
        birth_date, nationality, net_worth_usd_billions, net_worth_provenance_json,
        career_start_year, investment_experience_years, official_website, social_accounts_json,
        verification_status, created_by_user_id, editorial_ranks_json, investment_profile_json,
        beliefs_timeline_json, source_links_json, created_at
      ) VALUES (?, ?, 'person', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const p of SEED_PERSONS) {
      const provenance = p.netWorthUsdBillions !== null
        ? {
            value: p.netWorthUsdBillions,
            displayValue: `${p.netWorthUsdBillions.toFixed(1)} میلیارد دلار`,
            sourceName: p.netWorthSource?.name ?? 'برآورد عمومی منابع معتبر مالی',
            sourceUrl: p.netWorthSource?.url ?? null,
            retrievedDate: p.netWorthSource?.date ?? '2026-11-15',
            effectiveDate: p.netWorthSource?.date ?? '2026-11-15',
            currency: 'USD',
            confidence: p.netWorthSource ? 'high' : 'medium',
            verificationStatus: 'verified',
          }
        : null;

      const invProfile = p.isInvestor
        ? {
            philosophyFa: p.investmentPhilosophyFa ?? 'تخصیص سرمایه منضبط مبتنی بر تحلیل بنیادی و افق بلندمدت.',
            preferredAssets: p.preferredAssets ?? ['سهام و دارایی‌های رشدی'],
            horizon: p.horizon ?? 'بلندمدت',
            notableExits: p.notableExits ?? [],
            isInvestor: true,
            analysisType: p.investmentPhilosophyFa ? 'public_disclosure' : 'ai_synthesis',
          }
        : null;

      const links = [];
      if (p.officialWebsite) links.push({ url: p.officialWebsite, sourceType: 'website', label: p.officialWebsite });
      if (p.socialAccounts.x) links.push({ url: p.socialAccounts.x, sourceType: 'x', label: 'X' });
      if (p.socialAccounts.youtube) links.push({ url: p.socialAccounts.youtube, sourceType: 'youtube', label: 'YouTube' });

      insPerson.run(
        p.id,
        p.id,
        p.name,
        p.nameFa,
        JSON.stringify(p.aliases),
        p.title,
        p.titleFa,
        p.shortBioFa,
        JSON.stringify(p.domains),
        JSON.stringify(p.roles),
        JSON.stringify(p.strategies),
        JSON.stringify(p.communities),
        JSON.stringify(p.organizations),
        p.birthDate,
        p.nationality,
        p.netWorthUsdBillions,
        provenance ? JSON.stringify(provenance) : null,
        p.careerStartYear,
        p.investmentExperienceYears,
        p.officialWebsite,
        JSON.stringify(p.socialAccounts),
        'verified',
        null,
        JSON.stringify(p.editorialRanks),
        invProfile ? JSON.stringify(invProfile) : null,
        '[]',
        JSON.stringify(links),
        now
      );
    }

    const insOrgAsEntity = db.prepare(
      `INSERT OR IGNORE INTO persons (
        id, slug, entity_type, name, name_fa, aliases_json, title, title_fa, short_bio_fa,
        domains_json, roles_json, strategies_json, communities_json, organizations_json,
        official_website, social_accounts_json, verification_status, editorial_ranks_json,
        source_links_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', '[]', '[]', ?, '{}', 'verified', ?, ?, ?)`
    );
    for (const o of SEED_ORGANIZATIONS) {
      const enrich = ORG_ENRICHMENTS[o.id];
      const entityType = enrich?.entityType ?? 'organization';
      insOrgAsEntity.run(
        o.id,
        o.id,
        entityType,
        o.name,
        o.nameFa,
        JSON.stringify([o.name, o.nameFa]),
        o.orgType,
        o.orgType,
        o.descriptionFa,
        JSON.stringify([o.domain]),
        JSON.stringify([o.orgType]),
        o.website ?? null,
        JSON.stringify(enrich?.editorialRanks ?? { [o.domain]: 10 }),
        o.website ? JSON.stringify([{ url: o.website, sourceType: 'website', label: o.name }]) : '[]',
        now
      );
    }

    const insContent = db.prepare(
      `INSERT OR IGNORE INTO content_items (
        id, canonical_url, normalized_url, source_specific_id, fingerprint,
        content_type, original_title, persian_title, original_language,
        persian_summary, key_takeaways_json, terminology_json, timestamps_json,
        published_at, ingested_at, author_id, attribution_role, domains_json,
        topic_ids_json, organization_ids_json, confidence_score,
        confidence_dimensions_json, limited_metadata_only, publication_status,
        model_version, prompt_version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const c of SEED_CONTENT_ITEMS) {
      const itemAny = c as ContentItem & { normalizedUrl?: string; fingerprint?: string };
      insContent.run(
        c.id,
        c.canonicalUrl,
        itemAny.normalizedUrl ?? normalizeSourceUrl(c.canonicalUrl),
        c.sourceSpecificId,
        itemAny.fingerprint ?? computeContentFingerprint(c.originalTitle, c.authorId, c.persianSummary),
        c.contentType,
        c.originalTitle,
        c.persianTitle,
        c.originalLanguage,
        c.persianSummary,
        JSON.stringify(c.keyTakeaways),
        JSON.stringify(c.terminology),
        JSON.stringify(c.timestamps ?? []),
        c.publishedAt,
        c.ingestedAt,
        c.authorId,
        c.attributionRole,
        JSON.stringify(c.domains),
        JSON.stringify(c.topicIds),
        JSON.stringify(c.organizationIds),
        c.confidenceScore,
        JSON.stringify(c.confidenceDimensions),
        c.limitedMetadataOnly ? 1 : 0,
        c.publicationStatus,
        c.modelVersion,
        c.promptVersion
      );
    }

    const insPos = db.prepare(
      `INSERT OR IGNORE INTO topic_positions (
        id, topic_id, person_id, stance, summary_fa, evidence_quote,
        source_title, source_url, published_at, is_direct_statement, confidence
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const tp of SEED_TOPIC_POSITIONS) {
      insPos.run(
        tp.id,
        tp.topicId,
        tp.personId,
        tp.stance,
        tp.summaryFa,
        tp.evidenceQuote,
        tp.sourceTitle,
        tp.sourceUrl,
        tp.publishedAt,
        tp.isDirectStatement ? 1 : 0,
        tp.confidence
      );
    }

    const insSource = db.prepare(
      `INSERT OR IGNORE INTO sources (
        id, name, source_type, url, person_id, status, poll_interval_hours,
        activation_watermark_date, last_polled_at, next_poll_at,
        discovered_count, success_rate, last_error
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const s of SEED_SOURCES) {
      insSource.run(
        s.id,
        s.name,
        s.sourceType,
        s.url,
        s.personId,
        s.status,
        s.pollIntervalHours,
        s.activationWatermarkDate,
        s.lastPolledAt,
        s.nextPollAt,
        s.discoveredCount,
        s.successRate,
        s.lastError
      );
    }

    const insRank = db.prepare(
      `INSERT OR IGNORE INTO ranking_configs (
        id, domain, topic_relevance_weight, personal_priority_weight,
        editorial_priority_weight, content_quality_weight, recency_weight, interest_match_weight
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const rk of SEED_RANKING_CONFIGS) {
      insRank.run(
        rk.id,
        rk.domain,
        rk.topicRelevanceWeight,
        rk.personalPriorityWeight,
        rk.editorialPriorityWeight,
        rk.contentQualityWeight,
        rk.recencyWeight,
        rk.interestMatchWeight
      );
    }

    db.prepare(`INSERT OR IGNORE INTO system_settings (key, value_json) VALUES (?, ?)`).run(
      'ai_config',
      JSON.stringify(NEWSROOM_AI_CONFIG_V21)
    );
    db.prepare(`INSERT OR IGNORE INTO system_settings (key, value_json) VALUES (?, ?)`).run(
      'launch_watermark',
      JSON.stringify({ isoDate: LAUNCH_WATERMARK_ISO })
    );

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  ensureV2Sync();
}
