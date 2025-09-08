export type PlanAction =
  | {
      type: 'tap';
      selector: {
        strategy: 'accessibilityId' | 'id' | 'androidUiAutomator';
        value: string;
      };
    }
  | {
      type: 'setValue';
      selector: {
        strategy: 'accessibilityId' | 'id' | 'androidUiAutomator';
        value: string;
      };
      text: string;
    }
  | {
      type: 'waitForVisible';
      selector: {
        strategy: 'accessibilityId' | 'id' | 'androidUiAutomator';
        value: string;
      };
      timeoutMs?: number;
    }
  | {type: 'pause'; ms: number};

export interface NLPlan {
  actions: PlanAction[];
}
