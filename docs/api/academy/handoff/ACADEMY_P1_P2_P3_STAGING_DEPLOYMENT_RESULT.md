# Migrasi PostgreSQL staging dan deployment Academy P1–P3

Status: **DEPLOYMENT_PASS_FRONTEND_WRITES_RELEASED**. PostgreSQL 16.16,
Academy 19.0.1.14.0, Library 19.0.1.1.0,
OpenAPI 2.8.0-academy.p1p2p3.1.

Source berasal dari ZIP P1–P3 SHA256 34c7b3e6dde7868157c7f3641ae8380f1b08dd88453cc7df408d66916cc3ff26; tidak memakai P4/P5/Koperasi.
Library dan source Academy lama tidak ditimpa. Descriptor aktif berada pada
.odoo-staging-data\academy-pg16-active.json, database khusus PG16 loopback 55433, Odoo 8070.
Kontrak runtime baru berada pada .academy-pg16-staging-20261213/release/openapi.yaml;
kontrak root lama dipertahankan sebagai input historis bukti rehearsal.

## Bukti dan pengujian

```json
{
  "validation": {
    "pass": true,
    "regression_tests": 95,
    "failed": 0,
    "errors": 0,
    "skipped": 0,
    "smoke": {
      "pass": true,
      "checks": 62,
      "actors": [
        "admin",
        "academic_admin",
        "student",
        "teacher"
      ],
      "business_mutations": false,
      "photo_upload_replace_positive": "Verified by unchanged Academy53 on synthetic fixtures; Library42 verified on the restored staging snapshot",
      "database": "smk_academy_p1p3_verify_20261213",
      "base": "http://127.0.0.1:18187"
    },
    "regression_log_sha256": "e82e9333f8b36a08fe3f326b988c186823bd28e0d3eea1a7f75619655dc2ac12",
    "restore_all_rows_and_files": true,
    "source_unchanged": true,
    "openapi": {
      "pass": true,
      "openapi_version": "2.8.0-academy.p1p2p3.1",
      "actual_responses_validated": 146,
      "annual_responses_validated": 22,
      "attendance_responses_validated": 54,
      "binary_responses_validated": 6,
      "covered_operations": [
        "post /api/v1/academy/profile/photo",
        "get /api/v1/academy/students/{id}",
        "get /api/v1/academy/students/{id}/photo",
        "patch /api/v1/academy/students/{id}",
        "get /api/v1/academy/teachers/{id}",
        "patch /api/v1/academy/teachers/{id}",
        "get /api/v1/academy/teachers/{id}/photo",
        "get /api/v1/academy/my-schedule",
        "get /api/v2/academy/my-schedule",
        "get /api/v1/academy/attendance/my",
        "get /api/v1/academy/attendance/my/recap"
      ]
    },
    "upgrade_integrity": {
      "pass": true,
      "strict_tables": 74,
      "business_columns_exact": true,
      "passwords_users_groups_school_tables_exact": true,
      "native_audit_timestamp_changes": [
        {
          "partner_id": 4414,
          "user_id": 2569,
          "field": "write_date",
          "before": "2026-12-09 00:00:41.471179",
          "after": "2026-12-13 07:45:25.346019"
        },
        {
          "partner_id": 3,
          "user_id": 2,
          "field": "write_date",
          "before": "2026-12-09 00:00:41.471179",
          "after": "2026-12-13 07:45:25.346019"
        },
        {
          "partner_id": 4426,
          "user_id": 2590,
          "field": "write_date",
          "before": "2026-12-09 00:00:41.471179",
          "after": "2026-12-13 07:45:25.346019"
        },
        {
          "partner_id": 4427,
          "user_id": 2591,
          "field": "write_date",
          "before": "2026-12-09 00:00:41.471179",
          "after": "2026-12-13 07:45:25.346019"
        }
      ],
      "write_uid_still_exact": true,
      "global_audit_column_exclusion": false,
      "all_original_attachment_metadata_exact": false,
      "business_attachment_metadata_exact": true,
      "cache_generated": true,
      "backup_dump_sha256": "7e815d8bcb5b2ac60c1bd3fe3e841ea9295b95a8f3825536d781bcbfb2805f95"
    },
    "regression_filestore": {
      "pass": true,
      "original_references_verified": 248,
      "current_references_verified": 279
    },
    "regression_context": {
      "pass": true,
      "tests_passed": 95,
      "failed": 0,
      "errors": 0,
      "skipped": 0,
      "timeouts": 0,
      "academy_synthetic_passed": 53,
      "library_snapshot_passed": 42,
      "original_snapshot": {
        "passed": [
          "TestAcademyProfile.test_automatic_account_creation_keeps_initials_separate_from_uploaded_photo",
          "TestAcademyProfile.test_dimension_limit_and_metadata_removed",
          "TestAcademyProfile.test_foreign_profile_and_direct_attachment_token_denied",
          "TestAcademyProfile.test_invalid_size_type_svg_executable_and_spoofed_mime",
          "TestAcademyProfile.test_legacy_unscanned_photo_requires_admin_verification",
          "TestAcademyProfile.test_no_upload_target_or_biodata_fields",
          "TestAcademyProfile.test_profile_response_regression_and_admin_demographics",
          "TestAcademyProfile.test_proof_and_attachment_ownership_not_client_mutable",
          "TestAcademyProfile.test_real_scanner_rejects_synthetic_photo_signature",
          "TestAcademyProfile.test_revoked_teacher_role_cannot_upload_by_identity_link",
          "TestAcademyProfile.test_scanner_unavailable_reject_preserves_old_image_and_attachments",
          "TestAcademyProfile.test_student_upload_replace_relogin_and_backend_sync",
          "TestAcademyProfile.test_teacher_upload_and_native_photo_write",
          "TestAcademyProfile.test_unauthenticated_and_missing_csrf",
          "TestAttendanceHTTP.test_teacher_student_scope_and_audit",
          "TestAttendanceHistoryLegacy.test_missing_context_stays_null_without_current_identity_fallback",
          "TestAttendanceHistoryLegacy.test_partial_legacy_context_preserves_known_date",
          "TestFullIntegration.test_01_both_real_admins_module_matrix_and_no_technical_escalation",
          "TestFullIntegration.test_02_directory_search_filters_photo_and_privacy",
          "TestFullIntegration.test_03_live_identity_updates_new_student_and_no_account_borrower",
          "TestFullIntegration.test_04_enrolled_only_new_loans_and_history_survives_inactive",
          "TestFullIntegration.test_05_late_fine_projection_and_estimates_not_charged",
          "TestFullIntegration.test_06_all_damage_lost_types_and_teacher_staff_separation",
          "TestFullIntegration.test_07_partial_full_payment_both_modules_and_idempotent_retry",
          "TestFullIntegration.test_08_ownership_csrf_and_canonical_payment_permissions",
          "TestFullIntegration.test_09_library_pdfs_via_integrated_student_endpoints",
          "TestFullIntegration.test_10_academy_ledger_dispatch_no_duplicate_bill_or_receipt",
          "TestFullIntegration.test_11_new_master_photo_teacher_staff_and_option_projection",
          "TestFullIntegration.test_12_legacy_spp_dispatch_retry_and_receipt_pdf",
          "TestFullIntegration.test_13_scoped_module_admin_provisioning_without_technical_rights",
          "TestFullIntegration.test_14_native_payment_wizard_retry_uses_canonical_ledger",
          "TestFullIntegration.test_15_officer_directory_ui_resolves_only_minimal_options",
          "TestFullIntegration.test_16_cancelled_late_invoice_keeps_existing_replacement_policy",
          "TestFullIntegration.test_17_api_officer_selects_accountless_student_teacher_and_staff",
          "TestLibraryApprovedAdminScope.test_01_admin_reservation_and_cross_owner_cancel",
          "TestLibraryApprovedAdminScope.test_02_admin_payment_remaining_balance_audit_and_no_duplicates",
          "TestLibraryApprovedAdminScope.test_03_reports_scope_and_no_general_orm_grants",
          "TestLibraryApprovedAdminScope.test_04_no_self_approval_even_after_explicit_officer_assignment",
          "TestLibraryApprovedAdminScope.test_05_three_real_single_page_a5_pdfs",
          "TestPhaseOneCurriculum.test_active_schedule_prevents_silent_teacher_revocation",
          "TestPhaseOneCurriculum.test_class_requires_year",
          "TestPhaseOneCurriculum.test_future_assignment_does_not_grant_current_class_access",
          "TestPhaseOneCurriculum.test_productive_major_and_general_cross_major",
          "TestPhaseOneCurriculum.test_room_teacher_and_class_conflicts",
          "TestPhaseOneCurriculum.test_teacher_change_keeps_old_assignment",
          "TestScheduleIntegration.test_distinct_classes_and_teacher_conflict",
          "TestScheduleIntegration.test_personal_teacher_schedule_excludes_homeroom_only_slots",
          "TestScheduleIntegration.test_revision_retains_history",
          "TestScheduleIntegration.test_transfer_first_day_new_class",
          "TestSchoolLibraryApi.test_01_anonymous_and_csrf_enforced",
          "TestSchoolLibraryApi.test_02_catalog_categories_and_copies_crud_and_role_guards",
          "TestSchoolLibraryApi.test_03_loan_end_to_end_extensions_pdf_fines_invoices_and_receipts",
          "TestSchoolLibraryApi.test_04_reservation_5_stage_fifo_queue_and_fulfill_api",
          "TestSchoolLibraryApi.test_05_portal_student_and_school_academy_integration",
          "TestSchoolLibraryApi.test_06_five_roles_http_partial_payment_pay_fine_and_cross_period_api",
          "TestSchoolLibraryApi.test_07_all_44_operations_http_matrix",
          "TestSchoolLibraryApi.test_08_teacher_officer_reads_only_library_borrower_name",
          "TestSchoolLibrarySecurityAndP1.test_01_p0_catalog_category_copy_acl_and_record_rules",
          "TestSchoolLibrarySecurityAndP1.test_02_p0_loan_ownership_isolation_no_self_approval_and_empty_loan_guard",
          "TestSchoolLibrarySecurityAndP1.test_03_p1_transaction_validations_orm_state_guard_and_borrowed_protections",
          "TestSchoolLibrarySecurityAndP1.test_04_p1_reservation_5_stage_fifo_and_unallocated_stock_check",
          "TestSchoolLibrarySecurityAndP1.test_05_p1_late_return_fines_invoices_receipts_and_summary_report",
          "TestSchoolLibrarySecurityAndP1.test_06_extensions_incidents_and_due_notifications_deduplication",
          "TestSchoolLibrarySecurityAndP1.test_07_cross_period_report_incident_ledger_and_borrower_type_separation",
          "TestSchoolLibrarySecurityAndP1.test_08_five_roles_academy_admin_orm_and_partial_payment",
          "TestSchoolLibraryUiCrud.test_01_views_actions_and_menus_load",
          "TestSchoolLibraryUiCrud.test_02_catalog_category_and_copy_forms_and_buttons",
          "TestSchoolLibraryUiCrud.test_03_loan_workflow_buttons_approve_checkout_and_return",
          "TestSchoolLibraryUiCrud.test_04_loan_reject_and_cancel_buttons"
        ],
        "method_errors": [
          "TestAcademyProfile.test_assigned_teacher_photo_scope_keeps_pii_masked"
        ],
        "method_failures": [],
        "setup_error_classes": [
          "TestAttendanceHistoryHTTP",
          "TestScheduleYearHTTP"
        ],
        "not_executed": [
          "TestAttendanceHistoryHTTP.test_all_statuses_and_labels",
          "TestAttendanceHistoryHTTP.test_batch_serializer_bounded_queries",
          "TestAttendanceHistoryHTTP.test_cross_student_and_empty_history",
          "TestAttendanceHistoryHTTP.test_cross_year_semester_transfer_and_recap",
          "TestAttendanceHistoryHTTP.test_full_details_and_legacy_compatibility",
          "TestAttendanceHistoryHTTP.test_invalid_filters_rejected",
          "TestAttendanceHistoryHTTP.test_optional_legacy_marked_by_and_reason_null",
          "TestAttendanceHistoryHTTP.test_pagination_dates_and_combined_filters",
          "TestAttendanceHistoryHTTP.test_schedule_revision_and_archival_preserve_history",
          "TestAttendanceHistoryHTTP.test_substitute_teacher_and_internal_notes",
          "TestAttendanceHistoryHTTP.test_unauthenticated_and_nonstudent_denied",
          "TestScheduleYearHTTP.test_active_year_and_historical_semester_filters",
          "TestScheduleYearHTTP.test_archived_historical_assignment_preserves_dates",
          "TestScheduleYearHTTP.test_authorized_empty_year",
          "TestScheduleYearHTTP.test_homeroom_scope_requires_current_assignment",
          "TestScheduleYearHTTP.test_invalid_year_and_unauthorized_history_same_404",
          "TestScheduleYearHTTP.test_known_holiday_cancellation_is_not_session",
          "TestScheduleYearHTTP.test_legacy_today_week_semester_shape",
          "TestScheduleYearHTTP.test_no_auth_and_role_revocation",
          "TestScheduleYearHTTP.test_pagination_order_disjoint_pages_and_v2",
          "TestScheduleYearHTTP.test_projection_does_not_create_sessions_or_change_enrollment",
          "TestScheduleYearHTTP.test_reject_forged_identity_and_bad_parameters",
          "TestScheduleYearHTTP.test_revision_chain_dates_and_original_teacher_immutable",
          "TestScheduleYearHTTP.test_student_annual_two_semesters_transfer_and_gap",
          "TestScheduleYearHTTP.test_teacher_annual_scoped_and_substitute"
        ],
        "native_summary": {
          "failed": 0,
          "errors": 3,
          "methods_started": 70
        },
        "skip_markers": 0,
        "timeout_markers": 0,
        "log_sha256": "9be600ebaa3c9cbfb66116311055fa0b7aac8f005f3d7fdb546d7987fc3d1d10"
      },
      "resolved_fixture_setup_errors": [
        "TestAttendanceHistoryHTTP",
        "TestScheduleYearHTTP"
      ],
      "resolved_fixture_method_errors": [
        "TestAcademyProfile.test_assigned_teacher_photo_scope_keeps_pii_masked"
      ],
      "synthetic_rerun": {
        "passed": [
          "TestAcademyProfile.test_assigned_teacher_photo_scope_keeps_pii_masked",
          "TestAcademyProfile.test_automatic_account_creation_keeps_initials_separate_from_uploaded_photo",
          "TestAcademyProfile.test_dimension_limit_and_metadata_removed",
          "TestAcademyProfile.test_foreign_profile_and_direct_attachment_token_denied",
          "TestAcademyProfile.test_invalid_size_type_svg_executable_and_spoofed_mime",
          "TestAcademyProfile.test_legacy_unscanned_photo_requires_admin_verification",
          "TestAcademyProfile.test_no_upload_target_or_biodata_fields",
          "TestAcademyProfile.test_profile_response_regression_and_admin_demographics",
          "TestAcademyProfile.test_proof_and_attachment_ownership_not_client_mutable",
          "TestAcademyProfile.test_real_scanner_rejects_synthetic_photo_signature",
          "TestAcademyProfile.test_revoked_teacher_role_cannot_upload_by_identity_link",
          "TestAcademyProfile.test_scanner_unavailable_reject_preserves_old_image_and_attachments",
          "TestAcademyProfile.test_student_upload_replace_relogin_and_backend_sync",
          "TestAcademyProfile.test_teacher_upload_and_native_photo_write",
          "TestAcademyProfile.test_unauthenticated_and_missing_csrf",
          "TestAttendanceHTTP.test_teacher_student_scope_and_audit",
          "TestAttendanceHistoryHTTP.test_all_statuses_and_labels",
          "TestAttendanceHistoryHTTP.test_batch_serializer_bounded_queries",
          "TestAttendanceHistoryHTTP.test_cross_student_and_empty_history",
          "TestAttendanceHistoryHTTP.test_cross_year_semester_transfer_and_recap",
          "TestAttendanceHistoryHTTP.test_full_details_and_legacy_compatibility",
          "TestAttendanceHistoryHTTP.test_invalid_filters_rejected",
          "TestAttendanceHistoryHTTP.test_optional_legacy_marked_by_and_reason_null",
          "TestAttendanceHistoryHTTP.test_pagination_dates_and_combined_filters",
          "TestAttendanceHistoryHTTP.test_schedule_revision_and_archival_preserve_history",
          "TestAttendanceHistoryHTTP.test_substitute_teacher_and_internal_notes",
          "TestAttendanceHistoryHTTP.test_unauthenticated_and_nonstudent_denied",
          "TestAttendanceHistoryLegacy.test_missing_context_stays_null_without_current_identity_fallback",
          "TestAttendanceHistoryLegacy.test_partial_legacy_context_preserves_known_date",
          "TestPhaseOneCurriculum.test_active_schedule_prevents_silent_teacher_revocation",
          "TestPhaseOneCurriculum.test_class_requires_year",
          "TestPhaseOneCurriculum.test_future_assignment_does_not_grant_current_class_access",
          "TestPhaseOneCurriculum.test_productive_major_and_general_cross_major",
          "TestPhaseOneCurriculum.test_room_teacher_and_class_conflicts",
          "TestPhaseOneCurriculum.test_teacher_change_keeps_old_assignment",
          "TestScheduleIntegration.test_distinct_classes_and_teacher_conflict",
          "TestScheduleIntegration.test_personal_teacher_schedule_excludes_homeroom_only_slots",
          "TestScheduleIntegration.test_revision_retains_history",
          "TestScheduleIntegration.test_transfer_first_day_new_class",
          "TestScheduleYearHTTP.test_active_year_and_historical_semester_filters",
          "TestScheduleYearHTTP.test_archived_historical_assignment_preserves_dates",
          "TestScheduleYearHTTP.test_authorized_empty_year",
          "TestScheduleYearHTTP.test_homeroom_scope_requires_current_assignment",
          "TestScheduleYearHTTP.test_invalid_year_and_unauthorized_history_same_404",
          "TestScheduleYearHTTP.test_known_holiday_cancellation_is_not_session",
          "TestScheduleYearHTTP.test_legacy_today_week_semester_shape",
          "TestScheduleYearHTTP.test_no_auth_and_role_revocation",
          "TestScheduleYearHTTP.test_pagination_order_disjoint_pages_and_v2",
          "TestScheduleYearHTTP.test_projection_does_not_create_sessions_or_change_enrollment",
          "TestScheduleYearHTTP.test_reject_forged_identity_and_bad_parameters",
          "TestScheduleYearHTTP.test_revision_chain_dates_and_original_teacher_immutable",
          "TestScheduleYearHTTP.test_student_annual_two_semesters_transfer_and_gap",
          "TestScheduleYearHTTP.test_teacher_annual_scoped_and_substitute"
        ],
        "method_errors": [],
        "method_failures": [],
        "setup_error_classes": [],
        "not_executed": [],
        "native_summary": {
          "failed": 0,
          "errors": 0,
          "methods_started": 53
        },
        "skip_markers": 0,
        "timeout_markers": 0,
        "log_sha256": "e82e9333f8b36a08fe3f326b988c186823bd28e0d3eea1a7f75619655dc2ac12"
      },
      "methods": {
        "TestAttendanceHistoryHTTP.test_full_details_and_legacy_compatibility": {
          "module": "school_academy",
          "file": "tests/test_attendance_history_http.py",
          "source_sha256": "0939837efd10663ef508ada1bf130bfd35a138904b4b3d3f28ae8b883e9088af",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAttendanceHistoryHTTP.test_all_statuses_and_labels": {
          "module": "school_academy",
          "file": "tests/test_attendance_history_http.py",
          "source_sha256": "0939837efd10663ef508ada1bf130bfd35a138904b4b3d3f28ae8b883e9088af",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAttendanceHistoryHTTP.test_cross_year_semester_transfer_and_recap": {
          "module": "school_academy",
          "file": "tests/test_attendance_history_http.py",
          "source_sha256": "0939837efd10663ef508ada1bf130bfd35a138904b4b3d3f28ae8b883e9088af",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAttendanceHistoryHTTP.test_substitute_teacher_and_internal_notes": {
          "module": "school_academy",
          "file": "tests/test_attendance_history_http.py",
          "source_sha256": "0939837efd10663ef508ada1bf130bfd35a138904b4b3d3f28ae8b883e9088af",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAttendanceHistoryHTTP.test_schedule_revision_and_archival_preserve_history": {
          "module": "school_academy",
          "file": "tests/test_attendance_history_http.py",
          "source_sha256": "0939837efd10663ef508ada1bf130bfd35a138904b4b3d3f28ae8b883e9088af",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAttendanceHistoryHTTP.test_pagination_dates_and_combined_filters": {
          "module": "school_academy",
          "file": "tests/test_attendance_history_http.py",
          "source_sha256": "0939837efd10663ef508ada1bf130bfd35a138904b4b3d3f28ae8b883e9088af",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAttendanceHistoryHTTP.test_invalid_filters_rejected": {
          "module": "school_academy",
          "file": "tests/test_attendance_history_http.py",
          "source_sha256": "0939837efd10663ef508ada1bf130bfd35a138904b4b3d3f28ae8b883e9088af",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAttendanceHistoryHTTP.test_unauthenticated_and_nonstudent_denied": {
          "module": "school_academy",
          "file": "tests/test_attendance_history_http.py",
          "source_sha256": "0939837efd10663ef508ada1bf130bfd35a138904b4b3d3f28ae8b883e9088af",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAttendanceHistoryHTTP.test_cross_student_and_empty_history": {
          "module": "school_academy",
          "file": "tests/test_attendance_history_http.py",
          "source_sha256": "0939837efd10663ef508ada1bf130bfd35a138904b4b3d3f28ae8b883e9088af",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAttendanceHistoryHTTP.test_optional_legacy_marked_by_and_reason_null": {
          "module": "school_academy",
          "file": "tests/test_attendance_history_http.py",
          "source_sha256": "0939837efd10663ef508ada1bf130bfd35a138904b4b3d3f28ae8b883e9088af",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAttendanceHistoryHTTP.test_batch_serializer_bounded_queries": {
          "module": "school_academy",
          "file": "tests/test_attendance_history_http.py",
          "source_sha256": "0939837efd10663ef508ada1bf130bfd35a138904b4b3d3f28ae8b883e9088af",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAttendanceHistoryLegacy.test_missing_context_stays_null_without_current_identity_fallback": {
          "module": "school_academy",
          "file": "tests/test_attendance_history_http.py",
          "source_sha256": "0939837efd10663ef508ada1bf130bfd35a138904b4b3d3f28ae8b883e9088af",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAttendanceHistoryLegacy.test_partial_legacy_context_preserves_known_date": {
          "module": "school_academy",
          "file": "tests/test_attendance_history_http.py",
          "source_sha256": "0939837efd10663ef508ada1bf130bfd35a138904b4b3d3f28ae8b883e9088af",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAttendanceHTTP.test_teacher_student_scope_and_audit": {
          "module": "school_academy",
          "file": "tests/test_attendance_http.py",
          "source_sha256": "8980b857a9a5fe8fa26e662253ae583abf62ef9ec924d4e2606a339e73b6f68d",
          "evidence": "synthetic_empty_calendar"
        },
        "TestPhaseOneCurriculum.test_productive_major_and_general_cross_major": {
          "module": "school_academy",
          "file": "tests/test_phase1_curriculum.py",
          "source_sha256": "286a7bbc5b92b35a2ce4c938b6817c39cc63545b91da0aee89741a4cfb86257f",
          "evidence": "synthetic_empty_calendar"
        },
        "TestPhaseOneCurriculum.test_room_teacher_and_class_conflicts": {
          "module": "school_academy",
          "file": "tests/test_phase1_curriculum.py",
          "source_sha256": "286a7bbc5b92b35a2ce4c938b6817c39cc63545b91da0aee89741a4cfb86257f",
          "evidence": "synthetic_empty_calendar"
        },
        "TestPhaseOneCurriculum.test_teacher_change_keeps_old_assignment": {
          "module": "school_academy",
          "file": "tests/test_phase1_curriculum.py",
          "source_sha256": "286a7bbc5b92b35a2ce4c938b6817c39cc63545b91da0aee89741a4cfb86257f",
          "evidence": "synthetic_empty_calendar"
        },
        "TestPhaseOneCurriculum.test_class_requires_year": {
          "module": "school_academy",
          "file": "tests/test_phase1_curriculum.py",
          "source_sha256": "286a7bbc5b92b35a2ce4c938b6817c39cc63545b91da0aee89741a4cfb86257f",
          "evidence": "synthetic_empty_calendar"
        },
        "TestPhaseOneCurriculum.test_active_schedule_prevents_silent_teacher_revocation": {
          "module": "school_academy",
          "file": "tests/test_phase1_curriculum.py",
          "source_sha256": "286a7bbc5b92b35a2ce4c938b6817c39cc63545b91da0aee89741a4cfb86257f",
          "evidence": "synthetic_empty_calendar"
        },
        "TestPhaseOneCurriculum.test_future_assignment_does_not_grant_current_class_access": {
          "module": "school_academy",
          "file": "tests/test_phase1_curriculum.py",
          "source_sha256": "286a7bbc5b92b35a2ce4c938b6817c39cc63545b91da0aee89741a4cfb86257f",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAcademyProfile.test_student_upload_replace_relogin_and_backend_sync": {
          "module": "school_academy",
          "file": "tests/test_profile_http.py",
          "source_sha256": "72ded7d1b5f464bc69ba9eb225796f315931cfaba6385a086af45dcf726afc9a",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAcademyProfile.test_teacher_upload_and_native_photo_write": {
          "module": "school_academy",
          "file": "tests/test_profile_http.py",
          "source_sha256": "72ded7d1b5f464bc69ba9eb225796f315931cfaba6385a086af45dcf726afc9a",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAcademyProfile.test_foreign_profile_and_direct_attachment_token_denied": {
          "module": "school_academy",
          "file": "tests/test_profile_http.py",
          "source_sha256": "72ded7d1b5f464bc69ba9eb225796f315931cfaba6385a086af45dcf726afc9a",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAcademyProfile.test_revoked_teacher_role_cannot_upload_by_identity_link": {
          "module": "school_academy",
          "file": "tests/test_profile_http.py",
          "source_sha256": "72ded7d1b5f464bc69ba9eb225796f315931cfaba6385a086af45dcf726afc9a",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAcademyProfile.test_automatic_account_creation_keeps_initials_separate_from_uploaded_photo": {
          "module": "school_academy",
          "file": "tests/test_profile_http.py",
          "source_sha256": "72ded7d1b5f464bc69ba9eb225796f315931cfaba6385a086af45dcf726afc9a",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAcademyProfile.test_no_upload_target_or_biodata_fields": {
          "module": "school_academy",
          "file": "tests/test_profile_http.py",
          "source_sha256": "72ded7d1b5f464bc69ba9eb225796f315931cfaba6385a086af45dcf726afc9a",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAcademyProfile.test_unauthenticated_and_missing_csrf": {
          "module": "school_academy",
          "file": "tests/test_profile_http.py",
          "source_sha256": "72ded7d1b5f464bc69ba9eb225796f315931cfaba6385a086af45dcf726afc9a",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAcademyProfile.test_invalid_size_type_svg_executable_and_spoofed_mime": {
          "module": "school_academy",
          "file": "tests/test_profile_http.py",
          "source_sha256": "72ded7d1b5f464bc69ba9eb225796f315931cfaba6385a086af45dcf726afc9a",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAcademyProfile.test_dimension_limit_and_metadata_removed": {
          "module": "school_academy",
          "file": "tests/test_profile_http.py",
          "source_sha256": "72ded7d1b5f464bc69ba9eb225796f315931cfaba6385a086af45dcf726afc9a",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAcademyProfile.test_scanner_unavailable_reject_preserves_old_image_and_attachments": {
          "module": "school_academy",
          "file": "tests/test_profile_http.py",
          "source_sha256": "72ded7d1b5f464bc69ba9eb225796f315931cfaba6385a086af45dcf726afc9a",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAcademyProfile.test_real_scanner_rejects_synthetic_photo_signature": {
          "module": "school_academy",
          "file": "tests/test_profile_http.py",
          "source_sha256": "72ded7d1b5f464bc69ba9eb225796f315931cfaba6385a086af45dcf726afc9a",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAcademyProfile.test_assigned_teacher_photo_scope_keeps_pii_masked": {
          "module": "school_academy",
          "file": "tests/test_profile_http.py",
          "source_sha256": "72ded7d1b5f464bc69ba9eb225796f315931cfaba6385a086af45dcf726afc9a",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAcademyProfile.test_profile_response_regression_and_admin_demographics": {
          "module": "school_academy",
          "file": "tests/test_profile_http.py",
          "source_sha256": "72ded7d1b5f464bc69ba9eb225796f315931cfaba6385a086af45dcf726afc9a",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAcademyProfile.test_proof_and_attachment_ownership_not_client_mutable": {
          "module": "school_academy",
          "file": "tests/test_profile_http.py",
          "source_sha256": "72ded7d1b5f464bc69ba9eb225796f315931cfaba6385a086af45dcf726afc9a",
          "evidence": "synthetic_empty_calendar"
        },
        "TestAcademyProfile.test_legacy_unscanned_photo_requires_admin_verification": {
          "module": "school_academy",
          "file": "tests/test_profile_http.py",
          "source_sha256": "72ded7d1b5f464bc69ba9eb225796f315931cfaba6385a086af45dcf726afc9a",
          "evidence": "synthetic_empty_calendar"
        },
        "TestScheduleIntegration.test_distinct_classes_and_teacher_conflict": {
          "module": "school_academy",
          "file": "tests/test_schedule_integration.py",
          "source_sha256": "f26a9fd80efb58e445ac338db285357acda1bcc71b901119f6d80ba025381d23",
          "evidence": "synthetic_empty_calendar"
        },
        "TestScheduleIntegration.test_revision_retains_history": {
          "module": "school_academy",
          "file": "tests/test_schedule_integration.py",
          "source_sha256": "f26a9fd80efb58e445ac338db285357acda1bcc71b901119f6d80ba025381d23",
          "evidence": "synthetic_empty_calendar"
        },
        "TestScheduleIntegration.test_transfer_first_day_new_class": {
          "module": "school_academy",
          "file": "tests/test_schedule_integration.py",
          "source_sha256": "f26a9fd80efb58e445ac338db285357acda1bcc71b901119f6d80ba025381d23",
          "evidence": "synthetic_empty_calendar"
        },
        "TestScheduleIntegration.test_personal_teacher_schedule_excludes_homeroom_only_slots": {
          "module": "school_academy",
          "file": "tests/test_schedule_integration.py",
          "source_sha256": "f26a9fd80efb58e445ac338db285357acda1bcc71b901119f6d80ba025381d23",
          "evidence": "synthetic_empty_calendar"
        },
        "TestScheduleYearHTTP.test_student_annual_two_semesters_transfer_and_gap": {
          "module": "school_academy",
          "file": "tests/test_schedule_year_http.py",
          "source_sha256": "630702078906b424dff5637fa089738d721833a7f467cdf68ae02869f3abe0d8",
          "evidence": "synthetic_empty_calendar"
        },
        "TestScheduleYearHTTP.test_teacher_annual_scoped_and_substitute": {
          "module": "school_academy",
          "file": "tests/test_schedule_year_http.py",
          "source_sha256": "630702078906b424dff5637fa089738d721833a7f467cdf68ae02869f3abe0d8",
          "evidence": "synthetic_empty_calendar"
        },
        "TestScheduleYearHTTP.test_known_holiday_cancellation_is_not_session": {
          "module": "school_academy",
          "file": "tests/test_schedule_year_http.py",
          "source_sha256": "630702078906b424dff5637fa089738d721833a7f467cdf68ae02869f3abe0d8",
          "evidence": "synthetic_empty_calendar"
        },
        "TestScheduleYearHTTP.test_archived_historical_assignment_preserves_dates": {
          "module": "school_academy",
          "file": "tests/test_schedule_year_http.py",
          "source_sha256": "630702078906b424dff5637fa089738d721833a7f467cdf68ae02869f3abe0d8",
          "evidence": "synthetic_empty_calendar"
        },
        "TestScheduleYearHTTP.test_revision_chain_dates_and_original_teacher_immutable": {
          "module": "school_academy",
          "file": "tests/test_schedule_year_http.py",
          "source_sha256": "630702078906b424dff5637fa089738d721833a7f467cdf68ae02869f3abe0d8",
          "evidence": "synthetic_empty_calendar"
        },
        "TestScheduleYearHTTP.test_active_year_and_historical_semester_filters": {
          "module": "school_academy",
          "file": "tests/test_schedule_year_http.py",
          "source_sha256": "630702078906b424dff5637fa089738d721833a7f467cdf68ae02869f3abe0d8",
          "evidence": "synthetic_empty_calendar"
        },
        "TestScheduleYearHTTP.test_pagination_order_disjoint_pages_and_v2": {
          "module": "school_academy",
          "file": "tests/test_schedule_year_http.py",
          "source_sha256": "630702078906b424dff5637fa089738d721833a7f467cdf68ae02869f3abe0d8",
          "evidence": "synthetic_empty_calendar"
        },
        "TestScheduleYearHTTP.test_invalid_year_and_unauthorized_history_same_404": {
          "module": "school_academy",
          "file": "tests/test_schedule_year_http.py",
          "source_sha256": "630702078906b424dff5637fa089738d721833a7f467cdf68ae02869f3abe0d8",
          "evidence": "synthetic_empty_calendar"
        },
        "TestScheduleYearHTTP.test_authorized_empty_year": {
          "module": "school_academy",
          "file": "tests/test_schedule_year_http.py",
          "source_sha256": "630702078906b424dff5637fa089738d721833a7f467cdf68ae02869f3abe0d8",
          "evidence": "synthetic_empty_calendar"
        },
        "TestScheduleYearHTTP.test_reject_forged_identity_and_bad_parameters": {
          "module": "school_academy",
          "file": "tests/test_schedule_year_http.py",
          "source_sha256": "630702078906b424dff5637fa089738d721833a7f467cdf68ae02869f3abe0d8",
          "evidence": "synthetic_empty_calendar"
        },
        "TestScheduleYearHTTP.test_no_auth_and_role_revocation": {
          "module": "school_academy",
          "file": "tests/test_schedule_year_http.py",
          "source_sha256": "630702078906b424dff5637fa089738d721833a7f467cdf68ae02869f3abe0d8",
          "evidence": "synthetic_empty_calendar"
        },
        "TestScheduleYearHTTP.test_homeroom_scope_requires_current_assignment": {
          "module": "school_academy",
          "file": "tests/test_schedule_year_http.py",
          "source_sha256": "630702078906b424dff5637fa089738d721833a7f467cdf68ae02869f3abe0d8",
          "evidence": "synthetic_empty_calendar"
        },
        "TestScheduleYearHTTP.test_legacy_today_week_semester_shape": {
          "module": "school_academy",
          "file": "tests/test_schedule_year_http.py",
          "source_sha256": "630702078906b424dff5637fa089738d721833a7f467cdf68ae02869f3abe0d8",
          "evidence": "synthetic_empty_calendar"
        },
        "TestScheduleYearHTTP.test_projection_does_not_create_sessions_or_change_enrollment": {
          "module": "school_academy",
          "file": "tests/test_schedule_year_http.py",
          "source_sha256": "630702078906b424dff5637fa089738d721833a7f467cdf68ae02869f3abe0d8",
          "evidence": "synthetic_empty_calendar"
        },
        "TestLibraryApprovedAdminScope.test_01_admin_reservation_and_cross_owner_cancel": {
          "module": "school_library",
          "file": "tests/test_approved_admin_scope.py",
          "source_sha256": "593f8f082457e9f2b87ac629d29f331bd525e7ef6984f87447f48cf5cf6c85c7",
          "evidence": "restored_staging_snapshot"
        },
        "TestLibraryApprovedAdminScope.test_02_admin_payment_remaining_balance_audit_and_no_duplicates": {
          "module": "school_library",
          "file": "tests/test_approved_admin_scope.py",
          "source_sha256": "593f8f082457e9f2b87ac629d29f331bd525e7ef6984f87447f48cf5cf6c85c7",
          "evidence": "restored_staging_snapshot"
        },
        "TestLibraryApprovedAdminScope.test_03_reports_scope_and_no_general_orm_grants": {
          "module": "school_library",
          "file": "tests/test_approved_admin_scope.py",
          "source_sha256": "593f8f082457e9f2b87ac629d29f331bd525e7ef6984f87447f48cf5cf6c85c7",
          "evidence": "restored_staging_snapshot"
        },
        "TestLibraryApprovedAdminScope.test_04_no_self_approval_even_after_explicit_officer_assignment": {
          "module": "school_library",
          "file": "tests/test_approved_admin_scope.py",
          "source_sha256": "593f8f082457e9f2b87ac629d29f331bd525e7ef6984f87447f48cf5cf6c85c7",
          "evidence": "restored_staging_snapshot"
        },
        "TestLibraryApprovedAdminScope.test_05_three_real_single_page_a5_pdfs": {
          "module": "school_library",
          "file": "tests/test_approved_admin_scope.py",
          "source_sha256": "593f8f082457e9f2b87ac629d29f331bd525e7ef6984f87447f48cf5cf6c85c7",
          "evidence": "restored_staging_snapshot"
        },
        "TestFullIntegration.test_01_both_real_admins_module_matrix_and_no_technical_escalation": {
          "module": "school_library",
          "file": "tests/test_full_integration.py",
          "source_sha256": "515b59fb81f7b87ee4c76890e028e106187512bd99f965f65158c238ce60f61d",
          "evidence": "restored_staging_snapshot"
        },
        "TestFullIntegration.test_02_directory_search_filters_photo_and_privacy": {
          "module": "school_library",
          "file": "tests/test_full_integration.py",
          "source_sha256": "515b59fb81f7b87ee4c76890e028e106187512bd99f965f65158c238ce60f61d",
          "evidence": "restored_staging_snapshot"
        },
        "TestFullIntegration.test_03_live_identity_updates_new_student_and_no_account_borrower": {
          "module": "school_library",
          "file": "tests/test_full_integration.py",
          "source_sha256": "515b59fb81f7b87ee4c76890e028e106187512bd99f965f65158c238ce60f61d",
          "evidence": "restored_staging_snapshot"
        },
        "TestFullIntegration.test_04_enrolled_only_new_loans_and_history_survives_inactive": {
          "module": "school_library",
          "file": "tests/test_full_integration.py",
          "source_sha256": "515b59fb81f7b87ee4c76890e028e106187512bd99f965f65158c238ce60f61d",
          "evidence": "restored_staging_snapshot"
        },
        "TestFullIntegration.test_05_late_fine_projection_and_estimates_not_charged": {
          "module": "school_library",
          "file": "tests/test_full_integration.py",
          "source_sha256": "515b59fb81f7b87ee4c76890e028e106187512bd99f965f65158c238ce60f61d",
          "evidence": "restored_staging_snapshot"
        },
        "TestFullIntegration.test_06_all_damage_lost_types_and_teacher_staff_separation": {
          "module": "school_library",
          "file": "tests/test_full_integration.py",
          "source_sha256": "515b59fb81f7b87ee4c76890e028e106187512bd99f965f65158c238ce60f61d",
          "evidence": "restored_staging_snapshot"
        },
        "TestFullIntegration.test_07_partial_full_payment_both_modules_and_idempotent_retry": {
          "module": "school_library",
          "file": "tests/test_full_integration.py",
          "source_sha256": "515b59fb81f7b87ee4c76890e028e106187512bd99f965f65158c238ce60f61d",
          "evidence": "restored_staging_snapshot"
        },
        "TestFullIntegration.test_08_ownership_csrf_and_canonical_payment_permissions": {
          "module": "school_library",
          "file": "tests/test_full_integration.py",
          "source_sha256": "515b59fb81f7b87ee4c76890e028e106187512bd99f965f65158c238ce60f61d",
          "evidence": "restored_staging_snapshot"
        },
        "TestFullIntegration.test_09_library_pdfs_via_integrated_student_endpoints": {
          "module": "school_library",
          "file": "tests/test_full_integration.py",
          "source_sha256": "515b59fb81f7b87ee4c76890e028e106187512bd99f965f65158c238ce60f61d",
          "evidence": "restored_staging_snapshot"
        },
        "TestFullIntegration.test_10_academy_ledger_dispatch_no_duplicate_bill_or_receipt": {
          "module": "school_library",
          "file": "tests/test_full_integration.py",
          "source_sha256": "515b59fb81f7b87ee4c76890e028e106187512bd99f965f65158c238ce60f61d",
          "evidence": "restored_staging_snapshot"
        },
        "TestFullIntegration.test_11_new_master_photo_teacher_staff_and_option_projection": {
          "module": "school_library",
          "file": "tests/test_full_integration.py",
          "source_sha256": "515b59fb81f7b87ee4c76890e028e106187512bd99f965f65158c238ce60f61d",
          "evidence": "restored_staging_snapshot"
        },
        "TestFullIntegration.test_12_legacy_spp_dispatch_retry_and_receipt_pdf": {
          "module": "school_library",
          "file": "tests/test_full_integration.py",
          "source_sha256": "515b59fb81f7b87ee4c76890e028e106187512bd99f965f65158c238ce60f61d",
          "evidence": "restored_staging_snapshot"
        },
        "TestFullIntegration.test_13_scoped_module_admin_provisioning_without_technical_rights": {
          "module": "school_library",
          "file": "tests/test_full_integration.py",
          "source_sha256": "515b59fb81f7b87ee4c76890e028e106187512bd99f965f65158c238ce60f61d",
          "evidence": "restored_staging_snapshot"
        },
        "TestFullIntegration.test_14_native_payment_wizard_retry_uses_canonical_ledger": {
          "module": "school_library",
          "file": "tests/test_full_integration.py",
          "source_sha256": "515b59fb81f7b87ee4c76890e028e106187512bd99f965f65158c238ce60f61d",
          "evidence": "restored_staging_snapshot"
        },
        "TestFullIntegration.test_15_officer_directory_ui_resolves_only_minimal_options": {
          "module": "school_library",
          "file": "tests/test_full_integration.py",
          "source_sha256": "515b59fb81f7b87ee4c76890e028e106187512bd99f965f65158c238ce60f61d",
          "evidence": "restored_staging_snapshot"
        },
        "TestFullIntegration.test_16_cancelled_late_invoice_keeps_existing_replacement_policy": {
          "module": "school_library",
          "file": "tests/test_full_integration.py",
          "source_sha256": "515b59fb81f7b87ee4c76890e028e106187512bd99f965f65158c238ce60f61d",
          "evidence": "restored_staging_snapshot"
        },
        "TestFullIntegration.test_17_api_officer_selects_accountless_student_teacher_and_staff": {
          "module": "school_library",
          "file": "tests/test_full_integration.py",
          "source_sha256": "515b59fb81f7b87ee4c76890e028e106187512bd99f965f65158c238ce60f61d",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibraryApi.test_01_anonymous_and_csrf_enforced": {
          "module": "school_library",
          "file": "tests/test_library_api.py",
          "source_sha256": "82b220cac4d23931520cce8b5a13607bd5fca2b9658c0f588d9dec78610236de",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibraryApi.test_02_catalog_categories_and_copies_crud_and_role_guards": {
          "module": "school_library",
          "file": "tests/test_library_api.py",
          "source_sha256": "82b220cac4d23931520cce8b5a13607bd5fca2b9658c0f588d9dec78610236de",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibraryApi.test_03_loan_end_to_end_extensions_pdf_fines_invoices_and_receipts": {
          "module": "school_library",
          "file": "tests/test_library_api.py",
          "source_sha256": "82b220cac4d23931520cce8b5a13607bd5fca2b9658c0f588d9dec78610236de",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibraryApi.test_04_reservation_5_stage_fifo_queue_and_fulfill_api": {
          "module": "school_library",
          "file": "tests/test_library_api.py",
          "source_sha256": "82b220cac4d23931520cce8b5a13607bd5fca2b9658c0f588d9dec78610236de",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibraryApi.test_05_portal_student_and_school_academy_integration": {
          "module": "school_library",
          "file": "tests/test_library_api.py",
          "source_sha256": "82b220cac4d23931520cce8b5a13607bd5fca2b9658c0f588d9dec78610236de",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibraryApi.test_06_five_roles_http_partial_payment_pay_fine_and_cross_period_api": {
          "module": "school_library",
          "file": "tests/test_library_api.py",
          "source_sha256": "82b220cac4d23931520cce8b5a13607bd5fca2b9658c0f588d9dec78610236de",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibraryApi.test_07_all_44_operations_http_matrix": {
          "module": "school_library",
          "file": "tests/test_library_api.py",
          "source_sha256": "82b220cac4d23931520cce8b5a13607bd5fca2b9658c0f588d9dec78610236de",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibraryApi.test_08_teacher_officer_reads_only_library_borrower_name": {
          "module": "school_library",
          "file": "tests/test_library_api.py",
          "source_sha256": "82b220cac4d23931520cce8b5a13607bd5fca2b9658c0f588d9dec78610236de",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibrarySecurityAndP1.test_01_p0_catalog_category_copy_acl_and_record_rules": {
          "module": "school_library",
          "file": "tests/test_library_security_and_p1.py",
          "source_sha256": "31b101e0a87717b488e34df2a43535bcbb22b74d2ce71a2b3f1eb88c1a108442",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibrarySecurityAndP1.test_02_p0_loan_ownership_isolation_no_self_approval_and_empty_loan_guard": {
          "module": "school_library",
          "file": "tests/test_library_security_and_p1.py",
          "source_sha256": "31b101e0a87717b488e34df2a43535bcbb22b74d2ce71a2b3f1eb88c1a108442",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibrarySecurityAndP1.test_03_p1_transaction_validations_orm_state_guard_and_borrowed_protections": {
          "module": "school_library",
          "file": "tests/test_library_security_and_p1.py",
          "source_sha256": "31b101e0a87717b488e34df2a43535bcbb22b74d2ce71a2b3f1eb88c1a108442",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibrarySecurityAndP1.test_04_p1_reservation_5_stage_fifo_and_unallocated_stock_check": {
          "module": "school_library",
          "file": "tests/test_library_security_and_p1.py",
          "source_sha256": "31b101e0a87717b488e34df2a43535bcbb22b74d2ce71a2b3f1eb88c1a108442",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibrarySecurityAndP1.test_05_p1_late_return_fines_invoices_receipts_and_summary_report": {
          "module": "school_library",
          "file": "tests/test_library_security_and_p1.py",
          "source_sha256": "31b101e0a87717b488e34df2a43535bcbb22b74d2ce71a2b3f1eb88c1a108442",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibrarySecurityAndP1.test_06_extensions_incidents_and_due_notifications_deduplication": {
          "module": "school_library",
          "file": "tests/test_library_security_and_p1.py",
          "source_sha256": "31b101e0a87717b488e34df2a43535bcbb22b74d2ce71a2b3f1eb88c1a108442",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibrarySecurityAndP1.test_07_cross_period_report_incident_ledger_and_borrower_type_separation": {
          "module": "school_library",
          "file": "tests/test_library_security_and_p1.py",
          "source_sha256": "31b101e0a87717b488e34df2a43535bcbb22b74d2ce71a2b3f1eb88c1a108442",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibrarySecurityAndP1.test_08_five_roles_academy_admin_orm_and_partial_payment": {
          "module": "school_library",
          "file": "tests/test_library_security_and_p1.py",
          "source_sha256": "31b101e0a87717b488e34df2a43535bcbb22b74d2ce71a2b3f1eb88c1a108442",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibraryUiCrud.test_01_views_actions_and_menus_load": {
          "module": "school_library",
          "file": "tests/test_library_ui_crud.py",
          "source_sha256": "6c7ea318ba42ab65d20ab4bde734143d68b5662c380f75025eaed569f14d9882",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibraryUiCrud.test_02_catalog_category_and_copy_forms_and_buttons": {
          "module": "school_library",
          "file": "tests/test_library_ui_crud.py",
          "source_sha256": "6c7ea318ba42ab65d20ab4bde734143d68b5662c380f75025eaed569f14d9882",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibraryUiCrud.test_03_loan_workflow_buttons_approve_checkout_and_return": {
          "module": "school_library",
          "file": "tests/test_library_ui_crud.py",
          "source_sha256": "6c7ea318ba42ab65d20ab4bde734143d68b5662c380f75025eaed569f14d9882",
          "evidence": "restored_staging_snapshot"
        },
        "TestSchoolLibraryUiCrud.test_04_loan_reject_and_cancel_buttons": {
          "module": "school_library",
          "file": "tests/test_library_ui_crud.py",
          "source_sha256": "6c7ea318ba42ab65d20ab4bde734143d68b5662c380f75025eaed569f14d9882",
          "evidence": "restored_staging_snapshot"
        }
      },
      "candidate_sha256": "34c7b3e6dde7868157c7f3641ae8380f1b08dd88453cc7df408d66916cc3ff26",
      "source_policy": "Unchanged approved candidate and Library; independent fixtures; no test or business assertions patched"
    },
    "image_unit_tests": 7,
    "cleanup": {
      "database_dropped": "smk_academy_p1p3_verify_20261213",
      "temporary_filestore_removed": true,
      "http_stopped": true,
      "scanner_stopped": true,
      "evidence_retained": ".academy-pg16-staging-20261213\\validation"
    }
  },
  "write_gate_released": true,
  "local_smoke": {
    "pass": true,
    "checks": 62,
    "actors": [
      "admin",
      "academic_admin",
      "student",
      "teacher"
    ],
    "business_mutations": false,
    "photo_upload_replace_positive": "Verified by unchanged Academy53 on synthetic fixtures; Library42 verified on the restored staging snapshot",
    "database": "smk_academy_staging",
    "base": "http://127.0.0.1:8070"
  },
  "backup_verified": true,
  "public_smoke": {
    "pass": true,
    "checks": 62,
    "actors": [
      "admin",
      "academic_admin",
      "student",
      "teacher"
    ],
    "business_mutations": false,
    "photo_upload_replace_positive": "Verified by unchanged Academy53 on synthetic fixtures; Library42 verified on the restored staging snapshot",
    "database": "smk_academy_staging",
    "base": "https://sizing-prodigy-canister.ngrok-free.dev"
  },
  "public_verified": true,
  "maintenance_marker_present": false,
  "active_pg16_pointer_present": true
}
```

Bagian berikut menjelaskan mekanisme koordinator; hasil aktual hanya ditandai
PASS bila receipt di atas tersedia. Tahap yang belum tercatat belum dijalankan.

Backup final menggunakan exported snapshot saat semua tabel staging
dikunci dari penulisan dan seluruh koneksi pengguna staging dihentikan.
Database PostgreSQL 12 dipagari default read-only dan ALLOW_CONNECTIONS=false;
service PostgreSQL 12 dan database senator tidak diubah. Semua row hash termasuk
password/account/group, sequence, constraint/index dan blob direkonsiliasi saat
restore. Detail backup/restore/integritas dalam direktori privat
.academy-pg16-staging-20261213; tidak mengekspor kredensial/dump ke handoff publik.

Gate regresi terdiri dari 53 Academy pada fixture sintetis kosong dan 42 Library
pada restore snapshot PG16, dengan source yang sama dan seluruh 95 ID metode wajib PASS;
ini bukan pengulangan 21 gate PG16. Positive upload/replace foto dan fail-closed
scanner diuji di sana tanpa meninggalkan mutasi bisnis pada staging akhir.
Smoke akhir memakai akun approved existing, login/CSRF/profil/jadwal setahun/
kompatibilitas jadwal lama/kehadiran/rekap/Library/PDF serta OpenAPI aktual.

Rollback otomatis hanya sebelum akses tulis dibuka: database/filestore/source
PG12 lama tetap utuh dan diverifikasi. Setelah rilis tulis, jangan mengembalikan
snapshot PG12 yang stale; freeze kembali dan rekonsiliasi transaksi PG16 terlebih
dahulu. Tidak ada janji downgrade lintas versi tanpa rekonsiliasi data.

## Keterbatasan dan langkah berikutnya

Jika phase AWAITING_OWNER_PUBLIC_NETWORK_WRITE_GATE_CLOSED, data sudah dimigrasi
dan deployment lokal lulus tetapi akses bisnis tetap 503. Jalankan satu command
owner yang sama dengan --finish-public; tidak mengulang migrasi atau tes regresi.
Jika marker maintenance tidak ada dan public_verified=true, akses frontend sudah
dibuka setelah seluruh pemeriksaan kritis. Status detail ada pada
ACADEMY_P1_P2_P3_STAGING_MIGRATION_RESULT.json. Tidak menyentuh senator 8069,
konfigurasi global PG12, paket PG16 final atau pengembangan P4.
