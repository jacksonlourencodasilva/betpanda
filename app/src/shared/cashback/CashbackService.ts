import { HttpService } from "@/http/HttpService";
import { ClaimResult, UpcomingCashback } from "@/http/protocol";

const toDate = (value: string | number | Date | undefined): Date | undefined => {
  if (value === undefined) {
    return undefined;
  }
  if (value instanceof Date) {
    return value;
  }
  const date = new Date(value);
  return isNaN(date.getTime()) ? undefined : date;
};

export class CashbackService {
  constructor(private httpBackend: HttpService) {}

  async getCashbackState(): Promise<UpcomingCashback[]> {
    const response = await this.httpBackend.get<UpcomingCashback[]>("/user/cashback/next-upcoming");
    return response.map((item) => ({
      ...item,
      scheduledPayoutTime: toDate(item.scheduledPayoutTime),
    }));
  }

  async claimInstant(configId: number): Promise<ClaimResult> {
    return this.httpBackend.post<ClaimResult, null>(`/user/cashback/claim/${configId}`, null);
  }
}
