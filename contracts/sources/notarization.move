module tessera::notarization;

use std::string::String;
use iota::clock::Clock;
use iota::event;

// === Structs ===

public struct NotarizedDocument has key, store {
    id: UID,
    doc_hash: String,
    doc_type: String,
    related_trade_id: address,
    notarized_by: address,
    notarized_at: u64,
}

// === Events ===

public struct DocumentNotarized has copy, drop {
    doc_id: address,
    doc_hash: String,
    doc_type: String,
    trade_id: address,
    timestamp: u64,
}

// === Public Functions ===

public fun notarize(
    doc_hash: String,
    doc_type: String,
    related_trade_id: address,
    clock: &Clock,
    ctx: &mut TxContext,
): NotarizedDocument {
    let timestamp = clock.timestamp_ms();
    let doc = NotarizedDocument {
        id: object::new(ctx),
        doc_hash,
        doc_type,
        related_trade_id,
        notarized_by: ctx.sender(),
        notarized_at: timestamp,
    };

    event::emit(DocumentNotarized {
        doc_id: object::uid_to_address(&doc.id),
        doc_hash: doc.doc_hash,
        doc_type: doc.doc_type,
        trade_id: related_trade_id,
        timestamp,
    });

    doc
}

#[allow(lint(self_transfer))]
public fun notarize_and_transfer(
    doc_hash: String,
    doc_type: String,
    related_trade_id: address,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let doc = notarize(doc_hash, doc_type, related_trade_id, clock, ctx);
    transfer::transfer(doc, ctx.sender());
}

public fun verify(doc: &NotarizedDocument, expected_hash: &String): bool {
    &doc.doc_hash == expected_hash
}

// === View Functions ===

public fun get_doc_hash(doc: &NotarizedDocument): &String {
    &doc.doc_hash
}

public fun get_doc_type(doc: &NotarizedDocument): &String {
    &doc.doc_type
}

public fun get_related_trade_id(doc: &NotarizedDocument): address {
    doc.related_trade_id
}

public fun get_notarized_by(doc: &NotarizedDocument): address {
    doc.notarized_by
}

public fun get_notarized_at(doc: &NotarizedDocument): u64 {
    doc.notarized_at
}

public fun get_doc_id(doc: &NotarizedDocument): address {
    object::uid_to_address(&doc.id)
}

// === Test Helpers ===

#[test_only]
public fun destroy_for_testing(doc: NotarizedDocument) {
    let NotarizedDocument {
        id, doc_hash: _, doc_type: _, related_trade_id: _,
        notarized_by: _, notarized_at: _
    } = doc;
    object::delete(id);
}
