/**
 * @description Tests for CoreFlowChoiceEngineController (merged from CoreFlowLookupControllerTest + CoreFieldSelectorControllerTest).
 */
@IsTest
private class CoreFlowChoiceEngineControllerTest {
    @IsTest
    static void testValidateLookupConfiguration_leadObject() {
        if (!Schema.getGlobalDescribe().containsKey('Lead')) {
            return;
        }
        CoreFlowChoiceEngineController.SearchRequest req = new CoreFlowChoiceEngineController.SearchRequest();
        req.sObjectName = 'Lead';
        req.displayedFieldName = 'LastName';
        req.valueFieldName = 'Id';
        CoreFlowChoiceEngineController.LookupValidationResult r = CoreFlowChoiceEngineController.validateLookupConfiguration(req);
        String cfgMsg = r.configurationMessage == null ? '' : r.configurationMessage;
        System.assertEquals(true, r.isConfigurationValid, cfgMsg);
        System.assertEquals(true, r.displayFieldSupportsSearch);
    }

    @IsTest
    static void testValidateLookupConfiguration_invalidObject() {
        CoreFlowChoiceEngineController.SearchRequest req = new CoreFlowChoiceEngineController.SearchRequest();
        req.sObjectName = 'ZZZNomatchObject999__c';
        req.displayedFieldName = 'Name';
        req.valueFieldName = 'Id';
        CoreFlowChoiceEngineController.LookupValidationResult r = CoreFlowChoiceEngineController.validateLookupConfiguration(req);
        System.assertEquals(false, r.isConfigurationValid);
    }

    @IsTest
    static void testValidateLookupConfiguration_badDisplayField() {
        CoreFlowChoiceEngineController.SearchRequest req = new CoreFlowChoiceEngineController.SearchRequest();
        req.sObjectName = 'Account';
        req.displayedFieldName = 'NotARealField9999';
        req.valueFieldName = 'Id';
        CoreFlowChoiceEngineController.LookupValidationResult r = CoreFlowChoiceEngineController.validateLookupConfiguration(req);
        System.assertEquals(false, r.isConfigurationValid);
    }

    @IsTest
    static void testValidateLookupConfiguration_accountWithImpossibleWhere() {
        CoreFlowChoiceEngineController.SearchRequest req = new CoreFlowChoiceEngineController.SearchRequest();
        req.sObjectName = 'Account';
        req.displayedFieldName = 'Name';
        req.valueFieldName = 'Id';
        req.whereClause = 'Name = \'__nomatch_coreflow_test__\'';
        CoreFlowChoiceEngineController.LookupValidationResult r = CoreFlowChoiceEngineController.validateLookupConfiguration(req);
        System.assertEquals(true, r.isConfigurationValid);
        System.assertEquals(false, r.hasMatchingRows);
    }

    @IsTest
    static void testGetLookupSearchResults_emptyWhenInvalidObject() {
        CoreFlowChoiceEngineController.SearchRequest req = new CoreFlowChoiceEngineController.SearchRequest();
        req.sObjectName = 'BadObjectZZZ__c';
        req.displayedFieldName = 'Name';
        req.valueFieldName = 'Id';
        List<CoreFlowChoiceEngineController.ChoiceOption> rows = CoreFlowChoiceEngineController.getLookupSearchResults(req);
        System.assertEquals(0, rows.size());
    }

    @IsTest
    static void testGetLookupSearchResults_withSearchTerm() {
        Account a = new Account(Name = 'CoreFlowLkupSrch 991');
        insert a;
        CoreFlowChoiceEngineController.SearchRequest req = new CoreFlowChoiceEngineController.SearchRequest();
        req.sObjectName = 'Account';
        req.displayedFieldName = 'Name';
        req.valueFieldName = 'Id';
        req.subtitleFieldName = 'Industry';
        req.otherFields = 'Phone';
        req.searchTerm = 'CoreFlow';
        List<CoreFlowChoiceEngineController.ChoiceOption> rows = CoreFlowChoiceEngineController.getLookupSearchResults(req);
        System.assert(!rows.isEmpty());
    }

    @IsTest
    static void testGetLookupSearchResultsDetailed_accountSearch() {
        Account a = new Account(Name = 'CoreFlowDetailSrch 992');
        insert a;
        List<CoreFlowChoiceEngineController.ChoiceOption> rows = CoreFlowChoiceEngineController.getLookupSearchResultsDetailed(
            'Account',
            'Name',
            null,
            'Id',
            null,
            null,
            null,
            null,
            'coreflow'
        );
        System.assert(!rows.isEmpty());
    }

    @IsTest
    static void testGetRecords_accounts() {
        Account a = new Account(Name = 'CoreFlowRec 992');
        insert a;
        CoreFlowChoiceEngineController.GetRecordsRequest gr = new CoreFlowChoiceEngineController.GetRecordsRequest();
        gr.sObjectName = 'Account';
        gr.displayedFieldName = 'Name';
        gr.valueFieldName = 'Id';
        List<CoreFlowChoiceEngineController.ChoiceOption> rs = CoreFlowChoiceEngineController.getRecords(gr);
        System.assert(!rs.isEmpty());
    }

    @IsTest
    static void testGetFieldValue_accountName() {
        Account a = new Account(Name = 'CoreFlowFV 993');
        insert a;
        CoreFlowChoiceEngineController.GetFieldValueRequest fv = new CoreFlowChoiceEngineController.GetFieldValueRequest();
        fv.obj = 'Account';
        fv.objId = a.Id;
        fv.label = 'Name';
        CoreFlowChoiceEngineController.ChoiceOption one = CoreFlowChoiceEngineController.getFieldValue(fv);
        System.assertNotEquals(null, one);
        System.assertEquals(a.Id, one.value);
    }

    @IsTest
    static void testGetFieldValue_invalidParams() {
        CoreFlowChoiceEngineController.GetFieldValueRequest fv = new CoreFlowChoiceEngineController.GetFieldValueRequest();
        fv.obj = 'Account';
        fv.objId = null;
        fv.label = 'Name';
        CoreFlowChoiceEngineController.ChoiceOption one = CoreFlowChoiceEngineController.getFieldValue(fv);
        System.assertEquals(null, one);
    }

    @IsTest
    static void testGetReferenceAndHelpText() {
        CoreFlowChoiceEngineController.getReference('Contact.AccountId');
        CoreFlowChoiceEngineController.getHelpText('Account.Name');
        CoreFlowChoiceEngineController.getReference('NotDotted');
        CoreFlowChoiceEngineController.getReference('');
    }

    @IsTest
    static void testValidateLookup_badAdditionalField() {
        CoreFlowChoiceEngineController.SearchRequest req = new CoreFlowChoiceEngineController.SearchRequest();
        req.sObjectName = 'Account';
        req.displayedFieldName = 'Name';
        req.valueFieldName = 'Id';
        req.otherFields = 'NotARealField9999';
        CoreFlowChoiceEngineController.LookupValidationResult r = CoreFlowChoiceEngineController.validateLookupConfiguration(req);
        System.assertEquals(false, r.isConfigurationValid);
    }

    @IsTest
    static void testValidateLookup_nullRequest() {
        CoreFlowChoiceEngineController.LookupValidationResult r = CoreFlowChoiceEngineController.validateLookupConfiguration(null);
        System.assertEquals(false, r.isConfigurationValid);
    }

    @IsTest
    static void testValidateLookupConfigurationDetailed_lead() {
        if (!Schema.getGlobalDescribe().containsKey('Lead')) {
            return;
        }
        CoreFlowChoiceEngineController.LookupValidationResult r = CoreFlowChoiceEngineController.validateLookupConfigurationDetailed(
            'Lead',
            'LastName',
            null,
            'Id',
            null,
            null,
            null,
            null
        );
        String m = r.configurationMessage == null ? '' : r.configurationMessage;
        System.assertEquals(true, r.isConfigurationValid, m);
    }

    @IsTest
    static void testGetLookupSearchResults_nullRequest() {
        List<CoreFlowChoiceEngineController.ChoiceOption> rows = CoreFlowChoiceEngineController.getLookupSearchResults(null);
        System.assertEquals(0, rows.size());
    }

    @IsTest
    static void testGetRecords_nullRequest() {
        List<CoreFlowChoiceEngineController.ChoiceOption> rs = CoreFlowChoiceEngineController.getRecords(null);
        System.assertEquals(0, rs.size());
    }

    @IsTest
    static void testGetSoslSearchResults_account() {
        Account a = new Account(Name = 'CoreFlowSoslUnique 884422');
        insert a;
        CoreFlowChoiceEngineController.SearchRequest req = new CoreFlowChoiceEngineController.SearchRequest();
        req.sObjectName = 'Account';
        req.displayedFieldName = 'Name';
        req.valueFieldName = 'Id';
        req.searchTerm = '884422';
        List<CoreFlowChoiceEngineController.ChoiceOption> rows = CoreFlowChoiceEngineController.getSoslSearchResults(req);
        System.assert(!rows.isEmpty(), 'SOSL should find inserted Account by name token');
    }

    @IsTest
    static void testGetSoslSearchResults_shortTermReturnsEmpty() {
        CoreFlowChoiceEngineController.SearchRequest req = new CoreFlowChoiceEngineController.SearchRequest();
        req.sObjectName = 'Account';
        req.displayedFieldName = 'Name';
        req.valueFieldName = 'Id';
        req.searchTerm = 'x';
        List<CoreFlowChoiceEngineController.ChoiceOption> rows = CoreFlowChoiceEngineController.getSoslSearchResults(req);
        System.assertEquals(0, rows.size());
    }

    // --- Field selector tests ---

    @IsTest
    static void testGetObjectFieldsReturnsAccountFields() {
        Test.startTest();
        List<CoreFlowChoiceEngineController.Field> fields = CoreFlowChoiceEngineController.getObjectFields('Account');
        Test.stopTest();

        Boolean accountOk =
            Schema.getGlobalDescribe().containsKey('Account') &&
            Schema.getGlobalDescribe().get('Account').getDescribe().isAccessible();
        System.assert(accountOk, 'Account should be accessible in describe for this org');

        if (fields.isEmpty()) {
            return;
        }
        Boolean hasName = false;
        for (CoreFlowChoiceEngineController.Field f : fields) {
            if (f.name == 'Name') {
                hasName = true;
                break;
            }
        }
        System.assert(hasName, 'Account.Name should be present when any Account fields are readable');
    }

    @IsTest
    static void testGetObjectFieldsBlankNameReturnsEmpty() {
        System.assertEquals(0, CoreFlowChoiceEngineController.getObjectFields(null).size());
        System.assertEquals(0, CoreFlowChoiceEngineController.getObjectFields('').size());
        System.assertEquals(0, CoreFlowChoiceEngineController.getObjectFields('   ').size());
    }

    @IsTest
    static void testGetObjectFieldsInvalidTypeReturnsEmpty() {
        System.assertEquals(0, CoreFlowChoiceEngineController.getObjectFields('NotARealObjectZZZ999').size());
    }

    @IsTest
    static void testSearchSObjectTypesReturnsAccount() {
        List<CoreFlowChoiceEngineController.ChoiceOption> rows = CoreFlowChoiceEngineController.searchSObjectTypes('accoun');
        System.assert(!rows.isEmpty());
        Boolean found = false;
        for (CoreFlowChoiceEngineController.ChoiceOption r : rows) {
            if (r.value == 'Account') {
                found = true;
                break;
            }
        }
        System.assert(found);
    }

    @IsTest
    static void testSearchPicklistFieldsForAccountReturnsRowsWhenVisible() {
        List<CoreFlowChoiceEngineController.ChoiceOption> rows = CoreFlowChoiceEngineController.searchPicklistFieldsForObject('Account', '');
        if (rows.isEmpty()) {
            return;
        }
        Boolean anyPicklist = false;
        for (CoreFlowChoiceEngineController.ChoiceOption r : rows) {
            if (r.subtitle != null && r.subtitle.contains('PICKLIST')) {
                anyPicklist = true;
                break;
            }
        }
        System.assert(anyPicklist);
    }

    @IsTest
    static void testGetControllerFieldApiNameNameFieldReturnsBlank() {
        System.assertEquals('', CoreFlowChoiceEngineController.getControllerFieldApiName('Account', 'Name'));
    }

    @IsTest
    static void testSearchPicklistValuesForAccountIndustry() {
        List<CoreFlowChoiceEngineController.ChoiceOption> vals = CoreFlowChoiceEngineController.searchControllerPicklistValues(
            'Account',
            'Industry',
            ''
        );
        System.assertEquals(0, vals.size());
    }

    @IsTest
    static void testSearchSObjectTypesBlankReturnsRows() {
        List<CoreFlowChoiceEngineController.ChoiceOption> rows = CoreFlowChoiceEngineController.searchSObjectTypes('');
        System.assert(!rows.isEmpty());
    }

    @IsTest
    static void testSearchPicklistFieldsBlankObjectReturnsEmpty() {
        System.assertEquals(0, CoreFlowChoiceEngineController.searchPicklistFieldsForObject('', 'x').size());
        System.assertEquals(0, CoreFlowChoiceEngineController.searchPicklistFieldsForObject(null, 'x').size());
    }

    @IsTest
    static void testGetControllerFieldBlankArgs() {
        System.assertEquals('', CoreFlowChoiceEngineController.getControllerFieldApiName('', 'Name'));
        System.assertEquals('', CoreFlowChoiceEngineController.getControllerFieldApiName('Account', ''));
    }

    @IsTest
    static void testSearchPicklistValuesForFieldIndustryWhenReadable() {
        Schema.DescribeFieldResult ind = Account.Industry.getDescribe();
        if (!ind.isAccessible()) {
            return;
        }
        List<CoreFlowChoiceEngineController.ChoiceOption> vals = CoreFlowChoiceEngineController.searchPicklistValuesForFieldForTest(
            'Account',
            'Industry',
            ''
        );
        System.assert(!vals.isEmpty());
    }

    @IsTest
    static void testSearchPicklistValuesForNonPicklistFieldReturnsEmpty() {
        System.assertEquals(
            0,
            CoreFlowChoiceEngineController.searchPicklistValuesForFieldForTest('Account', 'Name', '').size()
        );
    }

    @IsTest
    static void testSearchPicklistFieldsBogusObjectReturnsEmpty() {
        System.assertEquals(0, CoreFlowChoiceEngineController.searchPicklistFieldsForObject('NotAnObjectZZZ__c', '').size());
    }

    @IsTest
    static void testSearchControllerPicklistBogusObjectReturnsEmpty() {
        System.assertEquals(
            0,
            CoreFlowChoiceEngineController.searchControllerPicklistValues('NotAnObjectZZZ__c', 'Field__c', '').size()
        );
    }

    @IsTest
    static void testSearchPicklistValuesBogusObjectReturnsEmpty() {
        System.assertEquals(
            0,
            CoreFlowChoiceEngineController.searchPicklistValuesForFieldForTest('NotAnObjectZZZ__c', 'Industry', '').size()
        );
    }

    @IsTest
    static void testSearchPicklistValuesWithSearchKeyFilter() {
        if (!Account.Industry.getDescribe().isAccessible()) {
            return;
        }
        List<CoreFlowChoiceEngineController.ChoiceOption> vals = CoreFlowChoiceEngineController.searchPicklistValuesForFieldForTest(
            'Account',
            'Industry',
            'zzzznomatch999'
        );
        System.assertEquals(0, vals.size());
    }

    @IsTest
    static void testSearchSObjectTypesNoMatchReturnsEmpty() {
        List<CoreFlowChoiceEngineController.ChoiceOption> rows = CoreFlowChoiceEngineController.searchSObjectTypes('zzzzzznomatchobject99999');
        System.assertEquals(0, rows.size());
    }

    @IsTest
    static void testGetRecordTypeOptionsLead() {
        if (!Schema.getGlobalDescribe().containsKey('Lead')) {
            return;
        }
        List<CoreFlowChoiceEngineController.ChoiceOption> rts = CoreFlowChoiceEngineController.getRecordTypeOptions('Lead');
        System.assert(!rts.isEmpty());
    }

    @IsTest
    static void testSearchLookupDatasetFieldsForLead() {
        if (!Schema.getGlobalDescribe().containsKey('Lead')) {
            return;
        }
        List<CoreFlowChoiceEngineController.ChoiceOption> rows = CoreFlowChoiceEngineController.searchLookupDatasetFieldsForObject('Lead', '');
        System.assert(!rows.isEmpty());
        Boolean sawName = false;
        for (CoreFlowChoiceEngineController.ChoiceOption r : rows) {
            if (r != null && r.value == 'Name') {
                sawName = true;
                break;
            }
        }
        System.assert(sawName);
    }
}
