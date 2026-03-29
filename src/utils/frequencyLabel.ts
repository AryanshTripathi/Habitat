import type { FrequencyType, Weekday } from "../types/schema";

const FREQ_LABELS: Record<FrequencyType, string> = {
	daily: "Daily",
	weekly: "Weekly",
	monthly: "Monthly",
	custom: "Custom",
};

export function getFrequencyLabel(
	frequencyType: FrequencyType,
	customDaysJson: string,
): string {
	if (frequencyType === "daily") {
		return FREQ_LABELS[frequencyType];
	}
	try {
		const days = JSON.parse(customDaysJson) as Weekday[];
		
		if (frequencyType !== "custom" && days.length === 1) {
			const day = days[0];
			return `${FREQ_LABELS[frequencyType]} on ${day}`;
		}
		return days.length > 0 ? days.join(", ") : "Custom";
	} catch {
		return "Custom";
	}
}
