module tessera::trust_score;

use std::string::String;
use iota::clock::Clock;
use iota::event;

// === Structs ===

public struct TrustScore has key, store {
    id: UID,
    entity: address,
    score: u64,
    trades_completed: u64,
    total_volume_usd: u64,
    avg_completion_time_hours: u64,
    dispute_rate_bps: u64,
    last_updated: u64,
    attestation_hash: String,
}

public struct ScoreRegistry has key {
    id: UID,
    total_scores_issued: u64,
}

// === Events ===

public struct ScoreMinted has copy, drop {
    entity: address,
    score: u64,
    trades_completed: u64,
    timestamp: u64,
}

public struct ScoreUpdated has copy, drop {
    entity: address,
    old_score: u64,
    new_score: u64,
    timestamp: u64,
}

// === Init ===

fun init(ctx: &mut TxContext) {
    let registry = ScoreRegistry {
        id: object::new(ctx),
        total_scores_issued: 0,
    };
    transfer::share_object(registry);
}

// === Score Calculation ===

public fun calculate_score(
    trades_completed: u64,
    total_volume_usd: u64,
    avg_completion_time_hours: u64,
    dispute_rate_bps: u64,
): u64 {
    // base_score = min(trades_completed * 100, 400)
    let base_score = if (trades_completed * 100 > 400) { 400 } else { trades_completed * 100 };

    // volume_score = min(total_volume_usd / 100_000, 200)
    let volume_score = if (total_volume_usd / 100_000 > 200) { 200 } else { total_volume_usd / 100_000 };

    // speed_score = max(200 - avg_completion_time_hours, 0)
    let speed_score = if (avg_completion_time_hours >= 200) { 0 } else { 200 - avg_completion_time_hours };

    // reliability_score = 200 - (dispute_rate_bps * 2)
    let reliability_score = if (dispute_rate_bps * 2 >= 200) { 0 } else { 200 - (dispute_rate_bps * 2) };

    // final_score = min(sum, 1000)
    let total = base_score + volume_score + speed_score + reliability_score;
    if (total > 1000) { 1000 } else { total }
}

// === Public Functions ===

public fun compute_and_mint_score(
    registry: &mut ScoreRegistry,
    entity_addr: address,
    trades_completed: u64,
    total_volume_usd: u64,
    avg_completion_time_hours: u64,
    dispute_rate_bps: u64,
    _total_trades: u64,
    attestation_hash: String,
    clock: &Clock,
    ctx: &mut TxContext,
): TrustScore {
    let score = calculate_score(
        trades_completed,
        total_volume_usd,
        avg_completion_time_hours,
        dispute_rate_bps,
    );

    let timestamp = clock.timestamp_ms();

    registry.total_scores_issued = registry.total_scores_issued + 1;

    let trust_score = TrustScore {
        id: object::new(ctx),
        entity: entity_addr,
        score,
        trades_completed,
        total_volume_usd,
        avg_completion_time_hours,
        dispute_rate_bps,
        last_updated: timestamp,
        attestation_hash,
    };

    event::emit(ScoreMinted {
        entity: entity_addr,
        score,
        trades_completed,
        timestamp,
    });

    trust_score
}

public fun compute_and_mint_score_and_transfer(
    registry: &mut ScoreRegistry,
    entity_addr: address,
    trades_completed: u64,
    total_volume_usd: u64,
    avg_completion_time_hours: u64,
    dispute_rate_bps: u64,
    total_trades: u64,
    attestation_hash: String,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let score = compute_and_mint_score(
        registry, entity_addr, trades_completed, total_volume_usd,
        avg_completion_time_hours, dispute_rate_bps, total_trades,
        attestation_hash, clock, ctx,
    );
    transfer::transfer(score, entity_addr);
}

public fun update_score(
    score: &mut TrustScore,
    new_trades: u64,
    new_volume: u64,
    new_avg_time: u64,
    new_disputes: u64,
    _new_total: u64,
    clock: &Clock,
    _ctx: &mut TxContext,
) {
    let old_score = score.score;

    score.trades_completed = new_trades;
    score.total_volume_usd = new_volume;
    score.avg_completion_time_hours = new_avg_time;
    score.dispute_rate_bps = new_disputes;

    let new_score_val = calculate_score(
        new_trades,
        new_volume,
        new_avg_time,
        new_disputes,
    );
    score.score = new_score_val;

    let timestamp = clock.timestamp_ms();
    score.last_updated = timestamp;

    event::emit(ScoreUpdated {
        entity: score.entity,
        old_score,
        new_score: new_score_val,
        timestamp,
    });
}

// === View Functions ===

public fun get_score(score: &TrustScore): u64 {
    score.score
}

public fun get_entity(score: &TrustScore): address {
    score.entity
}

public fun get_trades_completed(score: &TrustScore): u64 {
    score.trades_completed
}

public fun get_total_volume(score: &TrustScore): u64 {
    score.total_volume_usd
}

public fun get_avg_completion_time(score: &TrustScore): u64 {
    score.avg_completion_time_hours
}

public fun get_dispute_rate(score: &TrustScore): u64 {
    score.dispute_rate_bps
}

public fun get_last_updated(score: &TrustScore): u64 {
    score.last_updated
}

public fun get_attestation_hash(score: &TrustScore): &String {
    &score.attestation_hash
}

public fun get_total_scores_issued(registry: &ScoreRegistry): u64 {
    registry.total_scores_issued
}

public fun get_score_id(score: &TrustScore): address {
    object::uid_to_address(&score.id)
}

// === Test Helpers ===

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) {
    init(ctx);
}

#[test_only]
public fun destroy_for_testing(score: TrustScore) {
    let TrustScore {
        id, entity: _, score: _, trades_completed: _, total_volume_usd: _,
        avg_completion_time_hours: _, dispute_rate_bps: _, last_updated: _,
        attestation_hash: _
    } = score;
    object::delete(id);
}
