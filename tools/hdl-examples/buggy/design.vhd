-- Decade counter for one digit of a clock display.
-- It should count 0, 1, 2 ... 9, 0, 1 ... but it has a bug:
-- run the testbench and find it in the waveform.
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity decade is
  port (
    clk, rst : in  std_logic;
    digit    : out std_logic_vector(3 downto 0)
  );
end entity decade;

architecture rtl of decade is
  signal cnt : unsigned(3 downto 0);
begin
  process (clk)
  begin
    if rising_edge(clk) then
      if rst = '1' then
        cnt <= (others => '0');
      elsif cnt = 10 then  -- last digit: start again
        cnt <= (others => '0');
      else
        cnt <= cnt + 1;
      end if;
    end if;
  end process;

  digit <= std_logic_vector(cnt);
end architecture rtl;
