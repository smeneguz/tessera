#[test_only]
module tessera::notarization_tests;

use std::string;
use iota::test_scenario;
use iota::clock;
use tessera::notarization;

#[test]
fun test_notarize_and_verify() {
    let user = @0xA;
    let trade_id = @0xBEEF;
    let mut scenario = test_scenario::begin(user);

    scenario.next_tx(user);
    {
        let mut clock = clock::create_for_testing(scenario.ctx());
        clock::set_for_testing(&mut clock, 5000);

        let doc = notarization::notarize(
            string::utf8(b"sha256_hash_of_invoice_pdf"),
            string::utf8(b"invoice"),
            trade_id,
            &clock,
            scenario.ctx(),
        );

        assert!(*notarization::get_doc_hash(&doc) == string::utf8(b"sha256_hash_of_invoice_pdf"));
        assert!(*notarization::get_doc_type(&doc) == string::utf8(b"invoice"));
        assert!(notarization::get_related_trade_id(&doc) == trade_id);
        assert!(notarization::get_notarized_by(&doc) == user);
        assert!(notarization::get_notarized_at(&doc) == 5000);

        // Verify correct hash
        let correct_hash = string::utf8(b"sha256_hash_of_invoice_pdf");
        assert!(notarization::verify(&doc, &correct_hash) == true);

        // Verify tampered hash returns false
        let tampered_hash = string::utf8(b"tampered_hash");
        assert!(notarization::verify(&doc, &tampered_hash) == false);

        notarization::destroy_for_testing(doc);
        clock::destroy_for_testing(clock);
    };

    scenario.end();
}

#[test]
fun test_notarize_and_transfer() {
    let user = @0xA;
    let trade_id = @0xCAFE;
    let mut scenario = test_scenario::begin(user);

    scenario.next_tx(user);
    {
        let clock = clock::create_for_testing(scenario.ctx());
        notarization::notarize_and_transfer(
            string::utf8(b"bill_of_lading_hash"),
            string::utf8(b"bill_of_lading"),
            trade_id,
            &clock,
            scenario.ctx(),
        );
        clock::destroy_for_testing(clock);
    };

    // Check document owned by user
    scenario.next_tx(user);
    {
        let doc = scenario.take_from_sender<notarization::NotarizedDocument>();
        assert!(*notarization::get_doc_type(&doc) == string::utf8(b"bill_of_lading"));
        assert!(notarization::get_related_trade_id(&doc) == trade_id);
        scenario.return_to_sender(doc);
    };

    scenario.end();
}

#[test]
fun test_multiple_documents_for_same_trade() {
    let user = @0xA;
    let trade_id = @0xDEAD;
    let mut scenario = test_scenario::begin(user);

    scenario.next_tx(user);
    {
        let clock = clock::create_for_testing(scenario.ctx());

        let doc1 = notarization::notarize(
            string::utf8(b"invoice_hash"),
            string::utf8(b"invoice"),
            trade_id,
            &clock,
            scenario.ctx(),
        );

        let doc2 = notarization::notarize(
            string::utf8(b"certificate_hash"),
            string::utf8(b"certificate_of_origin"),
            trade_id,
            &clock,
            scenario.ctx(),
        );

        assert!(*notarization::get_doc_type(&doc1) == string::utf8(b"invoice"));
        assert!(*notarization::get_doc_type(&doc2) == string::utf8(b"certificate_of_origin"));

        notarization::destroy_for_testing(doc1);
        notarization::destroy_for_testing(doc2);
        clock::destroy_for_testing(clock);
    };

    scenario.end();
}
