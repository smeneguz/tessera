module tessera::trade_record;

use std::string::String;
use iota::clock::Clock;
use iota::event;

// === Constants ===

const STATUS_INITIATED: u8 = 0;
const STATUS_PAYMENT_CONFIRMED: u8 = 1;
const STATUS_GOODS_DELIVERED: u8 = 2;
const STATUS_COMPLETED: u8 = 3;
const STATUS_DISPUTED: u8 = 4;

const ENotImporter: u64 = 0;
const ENotExporter: u64 = 1;
const EInvalidStatus: u64 = 2;
const EPaymentNotConfirmed: u64 = 3;
const EDeliveryNotConfirmed: u64 = 4;
const ETradeAlreadyCompleted: u64 = 5;

// === Structs ===

public struct TradeRecord has key, store {
    id: UID,
    exporter: address,
    importer: address,
    commodity: String,
    value_usd: u64,
    documents_hash: String,
    payment_confirmed: bool,
    goods_delivered: bool,
    completed_at: u64,
    status: u8,
}

public struct TradeRegistry has key {
    id: UID,
    total_trades: u64,
    total_value_usd: u64,
}

// === Events ===

public struct TradeInitiated has copy, drop {
    trade_id: address,
    exporter: address,
    importer: address,
    value_usd: u64,
}

public struct TradeCompleted has copy, drop {
    trade_id: address,
    exporter: address,
    importer: address,
    value_usd: u64,
    timestamp: u64,
}

public struct TradeDisputed has copy, drop {
    trade_id: address,
    reporter: address,
}

// === Init ===

fun init(ctx: &mut TxContext) {
    let registry = TradeRegistry {
        id: object::new(ctx),
        total_trades: 0,
        total_value_usd: 0,
    };
    transfer::share_object(registry);
}

// === Public Functions ===

public fun initiate_trade(
    _registry: &mut TradeRegistry,
    importer_addr: address,
    commodity: String,
    value_usd: u64,
    documents_hash: String,
    clock: &Clock,
    ctx: &mut TxContext,
): TradeRecord {
    let _ = clock.timestamp_ms();
    let record = TradeRecord {
        id: object::new(ctx),
        exporter: ctx.sender(),
        importer: importer_addr,
        commodity,
        value_usd,
        documents_hash,
        payment_confirmed: false,
        goods_delivered: false,
        completed_at: 0,
        status: STATUS_INITIATED,
    };

    event::emit(TradeInitiated {
        trade_id: object::uid_to_address(&record.id),
        exporter: record.exporter,
        importer: record.importer,
        value_usd: record.value_usd,
    });

    record
}

#[allow(lint(share_owned))]
public fun initiate_trade_shared(
    registry: &mut TradeRegistry,
    importer_addr: address,
    commodity: String,
    value_usd: u64,
    documents_hash: String,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let record = initiate_trade(registry, importer_addr, commodity, value_usd, documents_hash, clock, ctx);
    transfer::share_object(record);
}

public fun confirm_payment(
    record: &mut TradeRecord,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    assert!(ctx.sender() == record.importer, ENotImporter);
    assert!(record.status == STATUS_INITIATED || record.status == STATUS_GOODS_DELIVERED, EInvalidStatus);
    let _ = clock.timestamp_ms();

    record.payment_confirmed = true;
    if (record.goods_delivered) {
        record.status = STATUS_GOODS_DELIVERED; // both done, ready to complete
    } else {
        record.status = STATUS_PAYMENT_CONFIRMED;
    };
}

public fun confirm_delivery(
    record: &mut TradeRecord,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    assert!(ctx.sender() == record.exporter, ENotExporter);
    assert!(record.status == STATUS_INITIATED || record.status == STATUS_PAYMENT_CONFIRMED, EInvalidStatus);
    let _ = clock.timestamp_ms();

    record.goods_delivered = true;
    if (record.payment_confirmed) {
        record.status = STATUS_PAYMENT_CONFIRMED; // both done, ready to complete
    } else {
        record.status = STATUS_GOODS_DELIVERED;
    };
}

public fun complete_trade(
    record: &mut TradeRecord,
    registry: &mut TradeRegistry,
    clock: &Clock,
    _ctx: &mut TxContext,
) {
    assert!(record.payment_confirmed, EPaymentNotConfirmed);
    assert!(record.goods_delivered, EDeliveryNotConfirmed);
    assert!(record.status != STATUS_COMPLETED, ETradeAlreadyCompleted);

    record.status = STATUS_COMPLETED;
    record.completed_at = clock.timestamp_ms();

    registry.total_trades = registry.total_trades + 1;
    registry.total_value_usd = registry.total_value_usd + record.value_usd;

    event::emit(TradeCompleted {
        trade_id: object::uid_to_address(&record.id),
        exporter: record.exporter,
        importer: record.importer,
        value_usd: record.value_usd,
        timestamp: record.completed_at,
    });
}

public fun dispute_trade(
    record: &mut TradeRecord,
    ctx: &mut TxContext,
) {
    assert!(record.status != STATUS_COMPLETED && record.status != STATUS_DISPUTED, EInvalidStatus);

    record.status = STATUS_DISPUTED;

    event::emit(TradeDisputed {
        trade_id: object::uid_to_address(&record.id),
        reporter: ctx.sender(),
    });
}

// === View Functions ===

public fun get_exporter(record: &TradeRecord): address {
    record.exporter
}

public fun get_importer(record: &TradeRecord): address {
    record.importer
}

public fun get_value_usd(record: &TradeRecord): u64 {
    record.value_usd
}

public fun get_status(record: &TradeRecord): u8 {
    record.status
}

public fun get_payment_confirmed(record: &TradeRecord): bool {
    record.payment_confirmed
}

public fun get_goods_delivered(record: &TradeRecord): bool {
    record.goods_delivered
}

public fun get_completed_at(record: &TradeRecord): u64 {
    record.completed_at
}

public fun get_total_trades(registry: &TradeRegistry): u64 {
    registry.total_trades
}

public fun get_total_value(registry: &TradeRegistry): u64 {
    registry.total_value_usd
}

public fun get_trade_id(record: &TradeRecord): address {
    object::uid_to_address(&record.id)
}

// === Test Helpers ===

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) {
    init(ctx);
}

#[test_only]
public fun destroy_for_testing(record: TradeRecord) {
    let TradeRecord {
        id, exporter: _, importer: _, commodity: _, value_usd: _,
        documents_hash: _, payment_confirmed: _, goods_delivered: _,
        completed_at: _, status: _
    } = record;
    object::delete(id);
}
