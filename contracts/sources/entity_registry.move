module tessera::entity_registry;

use std::string::String;
use iota::clock::Clock;
use iota::event;

// === Structs ===

public struct EntityProfile has key, store {
    id: UID,
    name: String,
    legal_entity_id: String,
    entity_type: u8,
    country_code: String,
    registered_at: u64,
}

public struct RegistryCap has key {
    id: UID,
}

// === Events ===

public struct EntityRegistered has copy, drop {
    entity_id: address,
    name: String,
    country_code: String,
    timestamp: u64,
}

// === Constants ===

const ENTITY_TYPE_BANK: u8 = 3;
const EInvalidEntityType: u64 = 0;

// === Init ===

fun init(ctx: &mut TxContext) {
    let cap = RegistryCap {
        id: object::new(ctx),
    };
    transfer::transfer(cap, ctx.sender());
}

// === Public Functions ===

public fun register_entity(
    name: String,
    legal_entity_id: String,
    entity_type: u8,
    country_code: String,
    clock: &Clock,
    ctx: &mut TxContext,
): EntityProfile {
    assert!(entity_type <= ENTITY_TYPE_BANK, EInvalidEntityType);

    let timestamp = clock.timestamp_ms();
    let profile = EntityProfile {
        id: object::new(ctx),
        name,
        legal_entity_id,
        entity_type,
        country_code,
        registered_at: timestamp,
    };

    event::emit(EntityRegistered {
        entity_id: object::uid_to_address(&profile.id),
        name: profile.name,
        country_code: profile.country_code,
        timestamp,
    });

    profile
}

#[allow(lint(self_transfer))]
public fun register_entity_and_transfer(
    name: String,
    legal_entity_id: String,
    entity_type: u8,
    country_code: String,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    let profile = register_entity(name, legal_entity_id, entity_type, country_code, clock, ctx);
    transfer::transfer(profile, ctx.sender());
}

// === View Functions ===

public fun get_name(profile: &EntityProfile): &String {
    &profile.name
}

public fun get_legal_entity_id(profile: &EntityProfile): &String {
    &profile.legal_entity_id
}

public fun get_entity_type(profile: &EntityProfile): u8 {
    profile.entity_type
}

public fun get_country_code(profile: &EntityProfile): &String {
    &profile.country_code
}

public fun get_registered_at(profile: &EntityProfile): u64 {
    profile.registered_at
}

public fun get_id(profile: &EntityProfile): address {
    object::uid_to_address(&profile.id)
}

public fun get_entity_info(profile: &EntityProfile): (String, String, u8, String, u64) {
    (profile.name, profile.legal_entity_id, profile.entity_type, profile.country_code, profile.registered_at)
}

// === Test Helpers ===

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) {
    init(ctx);
}

#[test_only]
public fun destroy_for_testing(profile: EntityProfile) {
    let EntityProfile { id, name: _, legal_entity_id: _, entity_type: _, country_code: _, registered_at: _ } = profile;
    object::delete(id);
}
