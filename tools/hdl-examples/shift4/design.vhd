-- 4-bit shift register: serial in, parallel out
library ieee;
use ieee.std_logic_1164.all;

entity shift4 is
  port (
    clk, rst, din : in  std_logic;
    q             : out std_logic_vector(3 downto 0)
  );
end entity shift4;

architecture rtl of shift4 is
  signal r : std_logic_vector(3 downto 0);
begin
  process (clk)
  begin
    if rising_edge(clk) then
      if rst = '1' then
        r <= "0000";
      else
        -- shift left; din enters at the right
        r <= r(2 downto 0) & din;
      end if;
    end if;
  end process;

  q <= r;
end architecture rtl;
