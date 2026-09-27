namespace Riftline
{
    /// <summary>An owned weapon with its ammo state.</summary>
    public class WeaponInstance
    {
        public readonly WeaponDef Def;
        public int Ammo;
        public int Reserve;

        public WeaponInstance(WeaponDef def)
        {
            Def = def;
            Refill();
        }

        public void Refill()
        {
            Ammo = Def.MagSize;
            Reserve = Def.Reserve;
        }
    }
}
