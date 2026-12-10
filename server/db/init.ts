import { getDb } from './schema';
import {
  SEED_COMMUNITIES,
  SEED_ORGANIZATIONS,
  SEED_PERSONS,
  SEED_TOPICS,
} from './seedData';
import {
  LAUNCH_WATERMARK_ISO,
  SEED_COLLECTIONS,
  SEED_CONTENT_ITEMS,
  SEED_RANKING_CONFIGS,
  SEED_RELATIONSHIPS,
  SEED_SOURCES,
  SEED_TOPIC_POSITIONS,
} from './seedContent';

function ensureNetworkSeedSync(): void {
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
    for (const r of SEED_RELATIONSHIPS) {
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
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function ensureSeeded(): void {
  const db = getDb();
  const countRow = db.prepare('SELECT COUNT(*) as c FROM persons').get() as { c: number };
  if (countRow.c > 0) {
    ensureNetworkSeedSync();
    return;
  }

  const now = '2026-12-10T07:00:00Z';

  db.exec('BEGIN');
  try {
    // Non-loginable editorial record for official curated collections
    db.prepare(
      `INSERT INTO users (id, email, display_name, password_hash, role, language_pref, onboarding_completed, briefing_frequency, plan_tier, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run('usr-editorial', 'editorial@darticle.local', 'تحریریه دارتیکل', '!SYSTEM_EDITORIAL!', 'system', 'fa', 1, 'daily', 'enterprise', now);

    // Seed Organizations
    const insOrg = db.prepare(
      `INSERT INTO organizations (id, name, name_fa, org_type, domain, description_fa, website)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const o of SEED_ORGANIZATIONS) {
      insOrg.run(o.id, o.name, o.nameFa, o.orgType, o.domain, o.descriptionFa, o.website ?? null);
    }

    // Seed Communities
    const insComm = db.prepare(
      `INSERT INTO communities (id, name, name_fa, description_fa, domain, member_person_ids_json)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const c of SEED_COMMUNITIES) {
      insComm.run(c.id, c.name, c.nameFa, c.descriptionFa, c.domain, JSON.stringify(c.memberPersonIds));
    }

    // Seed Topics
    const insTopic = db.prepare(
      `INSERT INTO topics (id, slug, name_en, name_fa, parent_id, domain, description_fa, related_topic_ids_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const t of SEED_TOPICS) {
      insTopic.run(t.id, t.slug, t.nameEn, t.nameFa, t.parentId, t.domain, t.descriptionFa, JSON.stringify(t.relatedTopicIds));
    }

    // Seed 100+ KOL Persons
    const insPerson = db.prepare(
      `INSERT INTO persons (
        id, slug, name, name_fa, aliases_json, title, title_fa, short_bio_fa,
        domains_json, roles_json, strategies_json, communities_json, organizations_json,
        birth_date, nationality, net_worth_usd_billions, net_worth_provenance_json,
        career_start_year, investment_experience_years, official_website, social_accounts_json,
        verification_status, created_by_user_id, editorial_ranks_json, investment_profile_json,
        beliefs_timeline_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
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
        now
      );
    }

    // Seed Verified Global Relationships
    const insRel = db.prepare(
      `INSERT INTO relationships (
        id, source_id, target_id, source_type, target_type, relationship_type,
        relationship_label_fa, status, evidence_source, evidence_url,
        start_date, end_date, confidence, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const r of SEED_RELATIONSHIPS) {
      insRel.run(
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

    // Seed Content Items
    const insContent = db.prepare(
      `INSERT INTO content_items (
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
      insContent.run(
        c.id,
        c.canonicalUrl,
        c.normalizedUrl,
        c.sourceSpecificId,
        c.fingerprint,
        c.contentType,
        c.originalTitle,
        c.persianTitle,
        c.originalLanguage,
        c.persianSummary,
        JSON.stringify(c.keyTakeaways),
        JSON.stringify(c.terminology),
        JSON.stringify(c.timestamps),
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

    // Seed Topic Positions
    const insPos = db.prepare(
      `INSERT INTO topic_positions (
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

    // Seed Collections
    const insCol = db.prepare(
      `INSERT INTO collections (
        id, owner_id, name, description, cover_image, is_public,
        tags_json, person_ids_json, topic_ids_json, cloned_from_id,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const col of SEED_COLLECTIONS) {
      insCol.run(
        col.id,
        col.ownerId,
        col.name,
        col.description,
        col.coverImage,
        col.isPublic ? 1 : 0,
        JSON.stringify(col.tags),
        JSON.stringify(col.personIds),
        JSON.stringify(col.topicIds),
        null,
        now,
        now
      );
    }

    // Seed Sources
    const insSource = db.prepare(
      `INSERT INTO sources (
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

    // Seed Ranking Configs
    const insRank = db.prepare(
      `INSERT INTO ranking_configs (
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

    // Seed Default AI & Platform Settings
    const defaultAiConfig = {
      provider: 'Google Gemini',
      model: 'gemini-4-hydrogen',
      promptVersion: 'darticle-fa-v1.2',
      outputLanguage: 'fa',
      maxSummarySentences: 3,
      autoPublishConfidenceThreshold: 0.80,
      reviewConfidenceThreshold: 0.55,
      systemPromptTemplate:
        'شما سردبیر هوش مصنوعی دارتیکل هستید. متن اصلی را تحلیل کرده و خلاصه‌ای موجز در ۲ تا ۴ جمله فارسی روان، حداکثر ۳ نکته کلیدی و اصطلاحات تخصصی ضروری استخراج کنید. هرگز نقل‌قول نسازید و اسامی خاص را دستکاری نکنید.',
    };
    db.prepare(`INSERT INTO system_settings (key, value_json) VALUES (?, ?)`).run(
      'ai_config',
      JSON.stringify(defaultAiConfig)
    );
    db.prepare(`INSERT INTO system_settings (key, value_json) VALUES (?, ?)`).run(
      'launch_watermark',
      JSON.stringify({ isoDate: LAUNCH_WATERMARK_ISO })
    );

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
