namespace TheRounds
{
    /// <summary>The three notes scattered around the ward (design doc §6), in map scan order of the N cells.</summary>
    public static class Notes
    {
        public static int Count => 3;

        public static string Title(int i)
        {
            switch (i)
            {
                case 0: return L.T("간호 일지 — 3월 14일", "NURSING LOG - MARCH 14");
                case 1: return L.T("찢어진 메모", "TORN MEMO");
                default: return L.T("경비 인수인계서", "SECURITY HANDOVER");
            }
        }

        public static string Body(int i)
        {
            switch (i)
            {
                case 0:
                    return L.T(
                        "환자들이 밤 2시에 누군가 침대 옆을 지나간다고 한다.\n\n회진은 없었다.\n\n7층 회진 기록은 작년에 폐기됐는데.",
                        "The patients say someone walks past their beds at 2 a.m.\n\nThere were no rounds.\n\nThe 7th-floor round records were destroyed last year.");
                case 1:
                    return L.T(
                        "그것은 빛을 본다.\n손전등을 꺼.\n\n숨을 땐 절대 보이지 마.\n사물함 안에서는 숨소리도 내지 마.",
                        "It sees the light.\nTurn off your flashlight.\n\nWhen you hide, never let it see you.\nInside the locker, don't even breathe.");
                default:
                    return L.T(
                        "엘리베이터 퓨즈 4개가 병동 곳곳에 흩어져 있음.\n전부 꽂기 전엔 절대 움직이지 않음.\n\n...그리고 달리지 마.\n발소리를 듣는다.",
                        "The 4 elevator fuses are scattered around the ward.\nIt will not move until all of them are in.\n\n...And don't run.\nIt hears footsteps.");
            }
        }
    }
}
