package com.sahayai.core.rules;

public enum TruthValue {
    TRUE,
    FALSE,
    UNKNOWN;

    public TruthValue not() {
        return switch (this) {
            case TRUE -> FALSE;
            case FALSE -> TRUE;
            case UNKNOWN -> UNKNOWN;
        };
    }

    public EligibilityStatus toEligibilityStatus() {
        return switch (this) {
            case TRUE -> EligibilityStatus.ELIGIBLE;
            case FALSE -> EligibilityStatus.NOT_ELIGIBLE;
            case UNKNOWN -> EligibilityStatus.NEED_INFO;
        };
    }
}
