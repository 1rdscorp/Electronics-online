-- 4-bit up counter with enable and synchronous reset
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity counter4 is
  port (
    clk, rst, en : in  std_logic;
    count        : out std_logic_vector(3 downto 0)
  );
end entity counter4;

architecture rtl of counter4 is
  signal cnt : unsigned(3 downto 0);
begin
  process (clk)
  begin
    if rising_edge(clk) then
      if rst = '1' then
        cnt <= (others => '0');
      elsif en = '1' then
        cnt <= cnt + 1;   -- 15 + 1 wraps around to 0
      end if;
    end if;
  end process;

  count <= std_logic_vector(cnt);
end architecture rtl;
