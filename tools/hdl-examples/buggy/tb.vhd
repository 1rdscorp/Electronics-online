-- Self-checking testbench for the decade counter
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity decade_tb is
end entity decade_tb;

architecture sim of decade_tb is
  signal clk     : std_logic := '0';
  signal rst     : std_logic := '1';
  signal digit   : std_logic_vector(3 downto 0);
  signal running : boolean := true;
begin
  dut: entity work.decade
    port map (clk => clk, rst => rst, digit => digit);

  clk <= not clk after 5 ns when running else '0';

  stimulus: process
  begin
    wait for 20 ns;
    rst <= '0';
    wait for 250 ns;               -- 25 clock cycles
    running <= false;
    wait;
  end process;

  -- every value must be a decimal digit, and after 9
  -- must come 0
  checker: process (clk)
    variable prev : integer := 0;
    variable now_d : integer;
  begin
    if falling_edge(clk) and rst = '0' then
      now_d := to_integer(unsigned(digit));
      if now_d > 9 then
        report "FAIL: digit = " & integer'image(now_d)
          severity error;
      elsif prev = 9 and now_d /= 0 then
        report "FAIL: 9 was not followed by 0"
          severity error;
      end if;
      prev := now_d;
    end if;
  end process;
end architecture sim;
